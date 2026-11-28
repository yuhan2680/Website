import {Comments, Page, PageFailure, Unavailable} from '../src/next-public';
import {loadDonations} from '../src/next-public-loaders';

export const config = { unstable_runtimeJS: false };

export const getServerSideProps = loadDonations;

export default function Donate({items, comments, failure}) {
  if (failure) return <PageFailure failure={failure} path="/donate"/>;
  return <Page title="赞助 · 小涵 Naiwenel" description="支持小涵的独立游戏开发。所有收到的赞助都会用于游戏开发。" path="/donate" hasComments>
    <header className="page-intro"><h1>赞助作者</h1><p>喜欢我的作品，就支持一下吧。所有接收到的资金均会用于游戏开发。</p></header>
    <section className="panel support-links"><h2>众筹网站</h2>
      {items === null ? <Unavailable name="赞助链接" path="/donate"/> : <ul className="donate-grid">
        {items.length ? items.map(({name,url},i) => <li key={i}><h3><a className="post-title" href={url}>{name}</a></h3></li>) : <li className="muted">暂时没有赞助链接。</li>}
      </ul>}
    </section>
    <Comments postId="donate" comments={comments}/>
  </Page>;
}
