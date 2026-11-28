export async function readCommentPage(db, postId, limit = 20, before = null) {
  const columns = 'SELECT id, nickname, content, created_at FROM comments WHERE post_id = ?';
  const query = before === null
    ? db.prepare(columns + ' ORDER BY id DESC LIMIT ?').bind(postId, limit + 1)
    : db.prepare(columns + ' AND id < ? ORDER BY id DESC LIMIT ?').bind(postId, before, limit + 1);
  const {results} = await query.all();
  const items = results.slice(0, limit);
  return {items, next: results.length > limit ? String(items.at(-1).id) : null};
}
