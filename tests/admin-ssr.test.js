import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {localDatabase} from '../scripts/local-d1.js';
import {readAdminPage} from '../src/next-admin-data.js';
import {getProfile, saveProfile} from '../server/profile.js';
import {database, savePost} from '../server/posts.js';

const request = new Request('https://naiwenel.com/admin');
const owner = async () => ({email: 'owner@example.invalid', csrf: 'test-session-secret'});
const sections = ['posts', 'comments', 'friendlinks', 'profile', 'projects', 'donations'];

test('admin SSR authenticates before reading any page data', async () => {
  const env = {
    ACCESS_TEAM_DOMAIN: 'https://demo.cloudflareaccess.com', ACCESS_AUD: 'admin', ADMIN_EMAIL: 'owner@example.invalid',
    get blog_comments() { assert.fail('an unauthorized request touched the database'); }
  };
  for (const section of sections) {
    const {status, props} = await readAdminPage(section, request, env);
    assert.equal(status, 401);
    assert.deepEqual(Object.keys(props), ['denied']);
  }
});

test('initial admin page data comes from D1 and contains only fields used for the current view', async t => {
  const {sqlite, binding} = localDatabase();
  t.after(() => sqlite.close());
  sqlite.exec(await readFile(new URL('../database/comments.sql', import.meta.url), 'utf8'));
  const env = {blog_comments: binding};
  const db = await database(env);
  await savePost(db, {title: 'SSR draft', category: '测试', excerpt: '', markdown: 'private draft body',
    slug: 'ssr-draft', status: 'draft'});
  const profile = await getProfile(env);
  await saveProfile(env, {...profile, name: '已保存的名字'});
  for (const section of sections) {
    const {status, props} = await readAdminPage(section, request, env, owner);
    assert.equal(status, 200);
    assert.equal(props.account, 'owner@example.invalid');
    assert.equal(props.section, section);
    assert.doesNotMatch(JSON.stringify(props), /test-session-secret|private draft body/);
    if (section === 'profile') assert.equal(props.data.name, '已保存的名字');
    if (section === 'comments') assert.deepEqual(props.data.items, []);
    if (section === 'posts') {
      assert.equal(props.data.total, 5);
      const post = props.data.items.find(item => item.title === 'SSR draft');
      assert.equal(post.status, 'draft');
      assert.deepEqual(Object.keys(post).sort(), ['category', 'id', 'status', 'title', 'updated_at']);
    }
    if (section === 'friendlinks') {
      assert.ok(props.data.items.length);
      assert.deepEqual(Object.keys(props.data.items[0]).sort(), ['id', 'name', 'sort_order', 'url']);
    }
    if (section === 'projects' || section === 'donations') {
      assert.ok(props.data.items[0].name);
      assert.equal(props.data.version, 1);
    }
  }
});

test('admin SSR returns a retryable error when an authorized content read fails', async t => {
  t.mock.method(console, 'error', () => {});
  for (const section of sections) {
    const {status, props} = await readAdminPage(section, request, {}, owner);
    assert.equal(status, 503);
    assert.equal(props.data, null);
    assert.equal(props.denied, undefined);
  }
});
