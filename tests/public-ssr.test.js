import test from 'node:test';
import assert from 'node:assert/strict';
import {localDatabase} from '../scripts/local-d1.js';
import {database, savePost} from '../server/posts.js';
import {getProfile, saveProfile} from '../server/profile.js';
import {loadHome, loadArchive, loadArticle, loadAbout, loadFriends, loadDonations} from '../src/next-public-loaders.js';

function setup(t) {
  const {sqlite, binding} = localDatabase();
  const key = Symbol.for('__cloudflare-context__');
  const original = globalThis[key];
  const env = {blog_comments: binding};
  globalThis[key] = {env};
  t.after(() => {
    if (original) globalThis[key] = original;
    else delete globalThis[key];
    sqlite.close();
  });
  sqlite.exec('CREATE TABLE comments (id INTEGER PRIMARY KEY, post_id TEXT, nickname TEXT, content TEXT, created_at TEXT)');
  return {sqlite, env, binding};
}

async function call(loader, path, params = {}) {
  const headers = new Headers();
  const res = {statusCode: 200, setHeader: (name, value) => headers.set(name, value)};
  const result = await loader({req:{method:'GET',headers:{host:'naiwenel.com'}}, res, resolvedUrl:path, params});
  return {...result, status:res.statusCode, headers};
}

test('public SSR responds to saved content, renders only published Markdown, and seeds comments from the correct thread', async t => {
  const {env, sqlite} = setup(t);
  const db = await database(env);
  const nickname = '访客';
  const sql = sqlite.prepare("INSERT INTO comments (post_id,nickname,content,created_at) VALUES (?,?,?,'2026-01-02 03:04:05')");
  const published = await savePost(db, {slug:'ssr-post', title:'SSR 文章', category:'测试', excerpt:'摘要',
    markdown:'**新文章**', status:'published'});
  await savePost(db, {slug:'ssr-draft', title:'SSR 草稿', category:'测试', excerpt:'',
    markdown:'未发布的正文', status:'draft'});
  for (const postId of ['index', 'friendlinks', 'donate', published.id]) sql.run(postId, nickname, postId + ' 留言');
  const profile = await getProfile(env);
  await saveProfile(env, {...profile, name:'更新后的名字', aboutMarkdown:'**更新后的简介**'});

  const {props: home} = await call(loadHome, '/');
  assert.equal(home.profile.name, '更新后的名字');
  assert.equal(home.posts.length, 3);
  assert.deepEqual(Object.keys(home.posts[0]).sort(), ['category','excerpt','published_at','slug','title']);
  assert.equal(home.comments.items[0].content, 'index 留言');
  const {props: archive} = await call(loadArchive, '/blog?q=SSR&category=' + encodeURIComponent('测试'));
  assert.deepEqual(archive.posts.map(post => post.slug), ['ssr-post']);
  const {props: article} = await call(loadArticle, '/posts/ssr-post', {slug:'ssr-post'});
  assert.match(article.post.html, /<strong>新文章<\/strong>/);
  assert.equal(article.comments.items[0].content, published.id + ' 留言');
  assert.doesNotMatch(JSON.stringify(article), /markdown|\*\*新文章\*\*|未发布的正文/);
  assert.equal((await call(loadArticle, '/posts/ssr-draft', {slug:'ssr-draft'})).status, 404);
  assert.deepEqual((await call(loadArticle, '/posts/ssr-post.html', {slug:'ssr-post.html'})).redirect,
    {destination:'/posts/ssr-post', statusCode:301});
  assert.match((await call(loadAbout, '/about')).props.html, /<strong>更新后的简介<\/strong>/);
  assert.equal((await call(loadFriends, '/friendlinks')).props.comments.items[0].content, 'friendlinks 留言');
  assert.equal((await call(loadDonations, '/donate')).props.comments.items[0].content, 'donate 留言');
});

test('SSR preserves available homepage panels and does not cache an outage as an empty success', async t => {
  t.mock.method(console, 'error', () => {});
  const {env, binding} = setup(t);
  env.blog_comments = {...binding, prepare(sql) {
    if (sql.includes('blog_migrations')) throw new Error('D1_ERROR: storage unavailable');
    return binding.prepare(sql);
  }};
  const {status, props, headers} = await call(loadHome, '/');
  assert.equal(status, 503);
  assert.equal(headers.get('Cache-Control'), 'no-store');
  assert.equal(headers.get('X-Robots-Tag'), 'noindex');
  assert.equal(props.posts, null);
  assert.ok(props.profile.name);
  assert.ok(props.projects.length);
  assert.deepEqual(props.comments, {items:[], next:null});
  assert.equal((await call(loadArchive, '/blog')).status, 503);
});
