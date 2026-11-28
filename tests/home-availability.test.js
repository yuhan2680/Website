import test from 'node:test';
import assert from 'node:assert/strict';
import {localDatabase} from '../scripts/local-d1.js';
import {handleRequest} from '../server/app.js';
import {database} from '../server/posts.js';
import {defaultProfile} from '../server/profile.js';
import {saveSetting} from '../server/settings.js';

const request = (path = '/', method = 'GET') => new Request('https://naiwenel.com' + path, {method});

test('settings pages and available homepage panels remain readable during a post storage failure', async t => {
  t.mock.method(console, 'error', () => {});
  const {sqlite, binding} = localDatabase();
  t.after(() => sqlite.close());
  const env = {blog_comments: binding};
  await saveSetting(env, 'profile', 1, {...defaultProfile, bio: '当前的个人简介'});
  await saveSetting(env, 'projects', 1, {items: [
    {name: '当前作品', description: '', platform: '', cover: '/cover.jpg', url: '/projects'}
  ]});
  let postChecks = 0;
  env.blog_comments = {...binding, prepare(sql) {
    if (sql.includes('blog_migrations')) {
      postChecks++;
      throw new Error('D1_ERROR: database temporarily unavailable');
    }
    return binding.prepare(sql);
  }};
  for (const path of ['/about', '/donate']) {
    assert.equal((await handleRequest(request(path), env)).status, 200);
  }
  assert.equal(postChecks, 0);
  const response = await handleRequest(request(), env);
  const page = await response.text();
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('X-Robots-Tag'), 'noindex');
  assert.match(page, /这里是小涵，希望你天天开心哦~/);
  assert.match(page, /当前的个人简介/);
  assert.match(page, /当前作品/);
  assert.match(page, /文章暂时无法加载/);
  assert.match(page, /href="\/">重新加载首页<\/a>/);
  assert.doesNotMatch(page, /暂时没有文章|新游戏现已发布/);
});

test('total database unavailability keeps the homepage and its HEAD status without exposing seed content', async t => {
  t.mock.method(console, 'error', () => {});
  const response = await handleRequest(request(), {});
  const page = await response.text();
  assert.match(page, /这里是小涵，希望你天天开心哦~/);
  for (const section of ['文章', '个人资料', '作品']) assert.ok(page.includes(section + '暂时无法加载'));
  assert.doesNotMatch(page, /暂时没有文章|暂时没有作品|新游戏现已发布|Godot 与游戏开发|逆性莫比乌斯/);
  const head = await handleRequest(request('/', 'HEAD'), {});
  for (const result of [response, head]) {
    assert.equal(result.status, 503);
    assert.equal(result.headers.get('Cache-Control'), 'no-store');
    assert.equal(result.headers.get('X-Robots-Tag'), 'noindex');
  }
  assert.equal(await head.text(), '');
});

test('profile read failures preserve articles and a genuinely empty project list', async t => {
  t.mock.method(console, 'error', () => {});
  const {sqlite, binding} = localDatabase();
  t.after(() => sqlite.close());
  const env = {blog_comments: binding};
  await database(env);
  await saveSetting(env, 'projects', 1, {items: []});
  sqlite.prepare('INSERT INTO site_settings (name,content,version) VALUES (?,?,?)').run('profile','invalid JSON',2);
  const response = await handleRequest(request(), env);
  const page = await response.text();
  assert.equal(response.status, 503);
  assert.match(page, /个人资料暂时无法加载/);
  assert.match(page, /新游戏现已发布/);
  assert.match(page, /暂时没有作品/);
  assert.doesNotMatch(page, /文章暂时无法加载|作品暂时无法加载|Godot 与游戏开发/);
});

test('a renderer failure follows the page error path rather than reporting an empty panel', async t => {
  t.mock.method(console, 'error', () => {});
  const {sqlite, binding} = localDatabase();
  t.after(() => sqlite.close());
  const env = {blog_comments: binding};
  await saveSetting(env, 'profile', 1, {...defaultProfile, tags: null});
  const response = await handleRequest(request(), env);
  const page = await response.text();
  assert.equal(response.status, 503);
  assert.match(page, /服务暂时不可用/);
  assert.doesNotMatch(page, /个人资料暂时无法加载|暂时没有文章/);
});
