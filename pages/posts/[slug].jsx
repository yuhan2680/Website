import {Comments, Page, PageFailure, PublishedDate, logo} from '../../src/next-public';
import {archiveUrl} from '../../src/next-public-url';
import {loadArticle} from '../../src/next-public-loaders';

export const config = { unstable_runtimeJS: false };

export const getServerSideProps = loadArticle;

export default function Article({post, neighbors, comments, failure}) {
  if (failure) return <PageFailure path="/blog" failure={failure}/>;
  return <Page path={'/posts/' + post.slug} title={post.title + ' · 小涵 Naiwenel'} description={post.excerpt} article hasComments>
    <div className="reading-layout"><a className="text-link" href="/blog">← 返回文章列表</a>
      <article className="article-container panel"><header className="article-header">
        <div className="post-meta"><a className="tag" href={archiveUrl({category:post.category})}>{post.category}</a>
          <PublishedDate value={post.published_at}/><span>约 {post.minutes} 分钟阅读</span></div>
        <h1>{post.title}</h1><p className="article-author"><img src={logo} width="28" height="28" alt="" decoding="async"/>小涵 Naiwenel</p>
      </header><div className="article-content" dangerouslySetInnerHTML={{__html:post.html}}/></article>
      {neighbors?.length > 0 && <nav className="post-neighbors" aria-label="相邻文章">{neighbors.map(item =>
        <a href={'/posts/' + item.slug} key={item.slug}><span className="eyebrow">{item.direction}</span><strong>{item.title} ↗</strong></a>
      )}</nav>}
      <Comments postId={post.id} title="文章留言" comments={comments}/>
    </div>
  </Page>;
}
