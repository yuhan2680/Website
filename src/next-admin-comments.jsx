import {PostedAt} from './next-public';

const sources = new Map([
  ['index', ['首页', '/']],
  ['friendlinks', ['友情链接', '/friendlinks']],
  ['donate', ['赞助', '/donate']]
]);

function CommentSource({item}) {
  const [name, path] = sources.get(item.post_id) || [
    item.title || item.post_id, item.slug && '/posts/' + item.slug
  ];
  return path ? <a href={path + '#comments'} target="_blank" rel="noopener">{name} ↗</a> : <span>{name}</span>;
}

export function CommentManager({data}) {
  if (!data) return <main className="comment-manager">
    <h1>留言管理</h1>
    <p className="list-error" role="alert">留言读取失败。 <a href="/admin/comments">重新加载</a></p>
  </main>;
  const {items, trash, hasCursor, next} = data;
  const firstPage = trash ? '/admin/comments?status=trash' : '/admin/comments';
  const action = trash ? '恢复' : '删除';
  return <main className="comment-manager">
    <div className="collection-heading">
      <h1>留言管理</h1>
      <nav className="admin-nav" aria-label="留言状态">
        <a href="/admin/comments" aria-current={!trash ? 'page' : undefined}>全部留言</a>
        <a href="/admin/comments?status=trash" aria-current={trash ? 'page' : undefined}>回收站</a>
      </nav>
    </div>
    <div id="commentNotice" role="status" aria-live="polite" />
    <div id="managedComments" data-method={trash ? 'PUT' : 'DELETE'}>
      {items.map(item => <article key={item.id} className="managed-comment">
        <div>
          <header><strong>{item.nickname}</strong><PostedAt value={item.created_at} />
            <CommentSource item={item} />
          </header>
          <p>{item.content}</p>
        </div>
        <button type="button" disabled data-id={item.id} className={trash ? '' : 'danger'}
          aria-label={action + '「' + item.nickname + '」的留言'}>{action}</button>
      </article>)}
    </div>
    <p id="noComments" className="subtle" hidden={items.length > 0}>
      {hasCursor || next ? '本页暂无留言。' : trash ? '回收站是空的。' : '暂无留言。'}
    </p>
    {(hasCursor || next) && <nav className="comment-pages" aria-label="留言分页">
      {hasCursor && <a href={firstPage}>返回第一页</a>}
      {next && <a href={firstPage + (trash ? '&' : '?') + 'before=' + next}>更早的留言 →</a>}
    </nav>}
  </main>;
}
