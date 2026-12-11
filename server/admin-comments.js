import {isMissingTable} from './d1.js';
import {HttpError} from './http.js';

const pageSize = 20;
const fields = 'id, post_id, nickname, content, created_at';
const createTrash = `CREATE TABLE IF NOT EXISTS comment_trash (
  id INTEGER PRIMARY KEY,
  post_id TEXT NOT NULL,
  nickname TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
)`;

export async function listAdminComments(db, url) {
  const trash = url.searchParams.get('status') === 'trash';
  const before = Number(url.searchParams.get('before'));
  const table = trash ? 'comment_trash' : 'comments';
  const hasCursor = Number.isSafeInteger(before) && before > 0;
  const query = db.prepare(`SELECT c.id, c.post_id, c.nickname, c.content, c.created_at,
      p.title, CASE WHEN p.status = 'published' THEN p.slug END AS slug
    FROM ${table} c LEFT JOIN posts p ON p.id = c.post_id
    ${hasCursor ? 'WHERE c.id < ?' : ''}
    ORDER BY c.id DESC LIMIT ?`);
  let results;
  try {
    const args = hasCursor ? [before, pageSize + 1] : [pageSize + 1];
    ({results} = await query.bind(...args).all());
  } catch (error) {
    // Existing sites have no trash table until the first deletion.
    if (!trash || !isMissingTable(error, 'comment_trash')) throw error;
    results = [];
  }
  const items = results.slice(0, pageSize);
  return {items, trash, hasCursor, next: results.length > pageSize ? items.at(-1).id : null};
}

export async function moveComment(db, id, restore) {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    throw new HttpError(400, '留言编号无效');
  }
  const source = restore ? 'comment_trash' : 'comments';
  const destination = restore ? 'comments' : 'comment_trash';
  // D1 commits the copy and removal together. An ID collision aborts both.
  const results = await db.batch([
    db.prepare(createTrash),
    db.prepare(`INSERT INTO ${destination} (${fields}) SELECT ${fields} FROM ${source} WHERE id = ?`).bind(Number(id)),
    db.prepare(`DELETE FROM ${source} WHERE id = ?`).bind(Number(id))
  ]);
  if (!results.at(-1).meta.changes) throw new HttpError(404, '这条留言已被处理，请刷新页面。');
}
