import Head from 'next/head';
import {assetPaths} from '../server/generated/assets.js';

export const siteName = '小涵Naiwenelの个人网站';
export const logo = '/assets/images/avatar-logo.jpg';
const origin = 'https://naiwenel.com';
const nav = [['/', '首页'], ['/blog', '文章列表'], ['/about', '关于我'], ['/friendlinks', '友情链接'], ['/donate', '赞助']];
const asset = path => assetPaths[path] || path;

function Navigation({path}) {
  const current = path.startsWith('/posts/') ? '/blog' : path;
  return <header className="site-header"><nav className="menu-container" aria-label="主导航">
    <a className="brand" href="/" aria-label="小涵 Naiwenel 首页">
      <img className="brand-mark" src={logo} width="36" height="36" alt=""/>
      <span>小涵<span className="brand-en">NAIWENEL</span></span>
    </a>
    <div className="menu-function">
      <button className="icon-button hamburger" id="hamburger" type="button" aria-label="展开导航菜单" aria-expanded="false" aria-controls="menuList">☰</button>
      <ul className="menu-list" id="menuList">{nav.map(([url,label]) =>
        <li key={url}><a className={'menu-item' + (url === current ? ' active' : '')} href={url} aria-current={url === current ? 'page' : undefined}>{label}</a></li>
      )}</ul>
      <span className="nav-divider" aria-hidden="true"/>
      <button className="icon-button" id="nightToggle" type="button" aria-label="切换到深色模式" aria-pressed="false">☾</button>
      <a className="rss-link" href="/rss.xml" aria-label="订阅 RSS">RSS ↗</a>
    </div>
  </nav></header>;
}

function Footer() {
  return <footer className="site-footer">
    <a className="footer-brand" href="/">{siteName}</a><p>以一灯燃百千灯，直至万灯皆明。</p>
    <div><a href="/rss.xml">RSS 订阅</a><span aria-hidden="true">·</span>
      <a href="https://github.com/yuhan2680/Website" target="_blank" rel="noopener noreferrer">本站源码 ↗</a>
      <span aria-hidden="true">·</span><a href="/friendlinks">交换友链</a></div>
  </footer>;
}

export function Page({title, description = '', path, article = false, hasComments = false, children}) {
  return <>
    <Head>
      <title>{title}</title>
      <meta name="description" content={description}/><meta name="color-scheme" content="light dark"/><meta name="theme-color" content="#060b12"/>
      <link rel="canonical" href={origin + path}/><meta property="og:locale" content="zh_CN"/>
      <meta property="og:type" content={article ? 'article' : 'website'}/><meta property="og:site_name" content={siteName}/>
      <meta property="og:title" content={title}/><meta property="og:description" content={description}/>
      <meta property="og:url" content={origin + path}/><meta property="og:image" content={origin + logo}/>
      <meta name="twitter:card" content="summary"/><link rel="icon" href={logo} type="image/jpeg"/>
      <link rel="alternate" type="application/rss+xml" title={siteName} href="/rss.xml"/>
      <link rel="stylesheet" href={asset('/assets/css/site.css')}/><link rel="stylesheet" href={asset('/assets/css/space.css')}/>
    </Head>
    <a className="skip-link" href="#main">跳到正文</a>
    <canvas id="space-canvas" aria-hidden="true"/>{path === '/' && <canvas className="solar-scene" aria-hidden="true"/>}
    <Navigation path={path}/>
    <main id="main" tabIndex="-1" className="site-main">{children}</main>
    <Footer/>
    <div className="live2d-controls">
      <button id="live2dToggle" className="widget-button" type="button" aria-label="加载 Live2D" aria-pressed="false">加载中</button>
      <button id="live2dSkin" className="widget-button" type="button" aria-label="切换 Live2D 皮肤" data-skin="green" hidden/>
      <p id="live2dStatus" role="status"/>
    </div>
    <button id="backToTop" type="button" className="icon-button" aria-label="返回顶部" hidden>↑</button>
    <script src={asset('/assets/js/site.js')} defer/>
    <script src={asset('/assets/js/space.js')} defer/>
    {path === '/' && <script src={asset('/assets/js/solar.js')} defer/>}
    <script src={asset('/assets/js/live2d.js')} defer/>
    {hasComments && <script src={asset('/assets/js/comments.js')} defer/>}
  </>;
}

export function PageFailure({failure, path}) {
  const heading = failure.status === 404 ? '页面不存在' : '暂时无法加载';
  return <Page title={heading + ' · 小涵 Naiwenel'} path={path}><section className="empty-page">
    <h1>{heading}</h1><p>{failure.message}</p>
    <a className="text-link" href="/blog">返回文章列表</a>
  </section></Page>;
}

export function Unavailable({name, path}) {
  return <p className="muted">{name}暂时无法加载。 <a className="text-link" href={path}>重新加载</a></p>;
}

export function PublishedDate({value}) {
  const iso = value?.slice(0, 10) || '';
  return <time dateTime={iso}>{iso.replaceAll('-', '.')}</time>;
}

export function PostCards({posts}) {
  if (!posts.length) return <p className="muted">暂时没有文章。</p>;
  return posts.map(post => <article key={post.slug} className="post-card" data-post-card="" data-category={post.category}>
    <div className="post-meta"><span className="tag">{post.category}</span><PublishedDate value={post.published_at}/></div>
    <h3><a href={'/posts/' + post.slug}>{post.title}</a></h3><p>{post.excerpt}</p>
    <a className="text-link" href={'/posts/' + post.slug}>点此阅读 <span aria-hidden="true">↗</span></a>
  </article>);
}

export function PostedAt({value}) {
  const raw = String(value || '');
  const iso = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(raw) ? raw.replace(' ', 'T') + 'Z' : raw;
  if (!iso || !Number.isFinite(Date.parse(iso))) return null;
  // The browser localizes the UTC timestamp once the comments script runs.
  const label = new Date(iso).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  return <time className="comment-time" dateTime={iso}>{label}</time>;
}

export function Comments({postId, title = '留言板', comments}) {
  const friend = postId === 'friendlinks';
  return <section className="comment-container panel" id="comments" aria-labelledby="commentsTitle">
    <div className="section-heading"><div><h2 id="commentsTitle">{title}</h2></div></div>
    {friend && <p className="muted small" id="friendCommentHint">交换友链时，请留下网站名称、地址和简介，有头像也可以附上链接。</p>}
    <form id="commentForm" className="comment-form" method="post" data-post-id={postId} aria-describedby={friend ? 'friendCommentHint' : undefined}>
      <div><label htmlFor="nickname">昵称 <span className="muted">（最多 20 字）</span></label>
        <input id="nickname" name="nickname" maxLength="20" required autoComplete="nickname" placeholder="怎么称呼你？"/></div>
      <div><label htmlFor="comment">留言 <span className="muted">（最多 500 字）</span></label>
        <textarea id="comment" name="content" maxLength="500" required rows="4" placeholder={friend ? '网站名称：\n网站地址：\n头像链接（选填）：\n简介：' : '写下你想说的话…'}/></div>
      <div hidden><label htmlFor="website">请留空</label><input id="website" name="website" autoComplete="off" tabIndex="-1"/></div>
      <div className="form-actions"><span className="muted small">留言会公开显示，请勿填写私人信息。</span><button id="sendComment" className="button primary" type="submit" disabled>提交评论</button></div>
    </form>
    <p id="commentStatus" className="status" role="status" aria-live="polite"/>
    <div id="commentList" className="comment-list" aria-busy="false" data-ssr="" data-next={comments?.next || undefined}>
      {comments === null ? '评论暂时无法加载。' : comments.items.length === 0 ? '还没有留言，来打个招呼吧。' : comments.items.map(item =>
        <article className="comment-item" key={item.id}>
          <div className="comment-nick">{item.nickname}</div><div className="comment-content">{item.content}</div>
          <PostedAt value={item.created_at}/>
        </article>
      )}
    </div>
    <button type="button" id="retryComments" className="button secondary" hidden={comments !== null}>重新加载</button>
    <button type="button" id="loadMoreComments" className="button secondary" hidden={!comments?.next}>加载更多留言</button>
    <noscript><p>开启 JavaScript 后可以发表留言。</p></noscript>
  </section>;
}
