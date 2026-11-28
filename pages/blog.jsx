import {Page, PageFailure, PostCards} from '../src/next-public';
import {loadArchive} from '../src/next-public-loaders';
import {archiveUrl} from '../src/next-public-url';

export const config = { unstable_runtimeJS: false };

export const getServerSideProps = loadArchive;

export default function Blog({posts, total, pages, options, filters, failure}) {
  if (failure) return <PageFailure path="/blog" failure={failure}/>;
  return <Page title="博客列表 · 小涵 Naiwenel" description="小涵的博客文章。" path="/blog">
    <header className="page-intro"><h1>博客列表</h1><p>这里记录了小涵的想法、日志与创作旅程。</p></header>
    <section id="articleArchive" aria-label="文章归档">
      <div className="archive-tools"><nav className="filter-group" aria-label="文章分类">
        {['', ...(filters || [])].map(category => <a key={category} href={archiveUrl(options,{category,page:1})} aria-current={category === options.category ? 'true' : undefined}>{category || '全部'}</a>)}
        {filters === null && <span className="muted small">分类暂时无法加载。</span>}
      </nav>
      <form className="search-box" id="archiveSearch" action="/blog" method="get" role="search">
        <input type="hidden" name="category" value={options.category}/><label className="sr-only" htmlFor="articleSearch">搜索文章</label>
        <input id="articleSearch" name="q" type="search" maxLength="100" defaultValue={options.q} placeholder="搜索文章" autoComplete="off"/>
        <button type="submit" aria-label="搜索文章" title="搜索文章"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5"/></svg></button>
      </form></div>
      <p id="archiveStatus" role="status" className="muted small">共 {total} 篇文章</p>
      <div className="archive-list"><PostCards posts={posts}/></div>
      <div id="archivePager"><nav className="archive-pagination" aria-label="文章分页">
        {options.page > 1 ? <a href={archiveUrl(options,{page:options.page-1})}>← 上一页</a> : <span/>}
        <span>第 {options.page} / {pages} 页</span>
        {options.page < pages && <a href={archiveUrl(options,{page:options.page+1})}>下一页 →</a>}
      </nav></div>
    </section>
  </Page>;
}
