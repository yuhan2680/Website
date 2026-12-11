import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {localDatabase} from '../scripts/local-d1.js';
import {createHandler, handleRequest} from '../server/app.js';
import {database} from '../server/posts.js';
import {readAdminPage} from '../src/next-admin-data.js';

const origin = 'https://naiwenel.com';
const owner = async () => ({email: 'owner@example.invalid', csrf: 'test-session'});
const headers = {Origin: origin, 'X-CSRF-Token': 'test-session'};

async function fixture(t) {
  const {sqlite, binding} = localDatabase();
  t.after(() => sqlite.close());
  sqlite.exec(await readFile(new URL('../database/comments.sql', import.meta.url), 'utf8'));
  const env = {blog_comments: binding};
  await database(env);
  const insert = sqlite.prepare('INSERT INTO comments (post_id, nickname, content, created_at) VALUES (?, ?, ?, ?)');
  const add = (post, text) => insert.run(post, '访客', text, '2025-12-09 15:42:00').lastInsertRowid;
  const handle = createHandler({authenticate: owner});
  const change = (id, method, auth = headers) =>
    handle(new Request(origin + '/admin/api/comments/' + id, {method, headers: auth}), env);
  async function list(query = '') {
    const request = new Request(origin + '/admin/comments' + query);
    const {status, props} = await readAdminPage('comments', request, env, owner);
    assert.equal(status, 200);
    return props.data;
  }
  async function published(post) {
    const response = await handle(new Request(origin + '/api/comments?post=' + post), env);
    assert.equal(response.status, 200);
    return response.json();
  }
  return {add, change, list, published, env};
}

test('deleting and restoring one legacy comment preserves its thread, date and neighbors', async t => {
  const {add, change, list, published} = await fixture(t);
  add('friendlinks', '同名留言');
  const id = add('friendlinks', '同名留言');
  add('index', '首页');
  const original = await published('friendlinks');
  assert.deepEqual((await list('?status=trash')).items, []);
  const deleted = await change(id, 'DELETE');
  assert.equal(deleted.status, 200);
  assert.equal(deleted.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await published('friendlinks'), original.slice(1));
  assert.equal((await published('index'))[0].content, '首页');
  assert.ok(!(await list()).items.some(item => item.id === id));
  const trash = await list('?status=trash');
  assert.equal(trash.trash, true);
  assert.deepEqual(trash.items.map(item => [item.id, item.post_id]), [[id, 'friendlinks']]);
  assert.equal((await change(id, 'PUT')).status, 200);
  assert.deepEqual(await published('friendlinks'), original);
  assert.deepEqual((await list('?status=trash')).items, []);
});

test('moderation requires an authenticated same-origin request and a valid single comment ID', async t => {
  const {add, change, published, env} = await fixture(t);
  const id = add('donate', '留言');
  const access = {ACCESS_TEAM_DOMAIN: 'https://demo.cloudflareaccess.com', ACCESS_AUD: 'admin', ADMIN_EMAIL: 'owner@example.invalid'};
  for (const method of ['DELETE', 'PUT']) {
    const request = new Request(origin + '/admin/api/comments/' + id, {method, headers});
    assert.equal((await handleRequest(request, {...env, ...access})).status, 401);
    assert.equal((await change(id, method, {Origin: origin})).status, 403);
    assert.equal((await change(id, method, {...headers, Origin: 'https://elsewhere.example'})).status, 403);
  }
  for (const invalid of ['0', '1x', '9007199254740993']) {
    const response = await change(invalid, 'DELETE');
    assert.ok(response.status >= 400 && response.status < 500);
  }
  assert.equal((await published('donate'))[0].id, id);
});

test('admin pagination includes all threads and remains stable when newer comments arrive', async t => {
  const {add, list} = await fixture(t);
  const oldest = add('post1', '旧留言');
  for (let i = 0; i < 20; i++) add('index', String(i));
  const first = await list();
  assert.equal(first.items.length, 20);
  add('donate', '新留言');
  const second = await list('?before=' + first.next);
  assert.deepEqual(second.items.map(item => item.id), [oldest]);
  assert.equal(second.next, null);
});
