import {Comments, Page, PageFailure, Unavailable, logo} from '../src/next-public';
import {loadFriends} from '../src/next-public-loaders';

export const config = { unstable_runtimeJS: false };

export const getServerSideProps = loadFriends;

export default function Friendlinks({links, avatarUrl, comments, failure}) {
  if (failure) return <PageFailure failure={failure} path="/friendlinks"/>;
  return <Page path="/friendlinks" title="友情链接 · 小涵 Naiwenel" description="朋友们的小站和我喜欢的网站。" hasComments>
    <header className="page-intro"><h1>友情链接</h1><p>这里收藏一些朋友们的小站和我喜欢的网站。</p></header>
    <div className="friend-container">
      {links === null && <Unavailable name="友情链接" path="/friendlinks"/>}
      {links?.length === 0 && <p className="muted">暂时没有友情链接。</p>}
      {links?.map(link => <a key={link.url} className="friend-card panel" href={link.url} target="_blank" rel="noopener noreferrer">
        <img src={link.avatar || logo} width="56" height="56" loading="lazy" decoding="async" referrerPolicy="no-referrer" alt={link.name + ' 的头像'}/>
        <div><h2>{link.name}</h2><p>{link.description}</p></div><span aria-hidden="true">↗</span>
      </a>)}
    </div>
    <section className="friend-info panel"><h2>交换友链</h2><p>欢迎在<a href="#comments">下方留言区</a>留下你的网站。</p>
      <dl><div><dt>名称</dt><dd>小涵 Naiwenel</dd></div><div><dt>地址</dt><dd><a href="https://naiwenel.com">https://naiwenel.com</a></dd></div>
        <div><dt>头像</dt><dd>{avatarUrl ? <a href={avatarUrl}>{avatarUrl}</a> : '暂时无法加载。'}</dd></div>
        <div><dt>简介</dt><dd>以一灯燃百千灯，直至万灯皆明。</dd></div></dl>
    </section>
    <Comments postId="friendlinks" title="友链留言" comments={comments}/>
  </Page>;
}
