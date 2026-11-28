import {Comments, Page, PageFailure, PostCards, Unavailable, siteName} from '../src/next-public';
import {loadHome} from '../src/next-public-loaders';

export const config = { unstable_runtimeJS: false };

export const getServerSideProps = loadHome;

function ProjectCards({projects}) {
  if (projects === null) return <Unavailable name="作品" path="/"/>;
  if (!projects.length) return <p className="muted">暂时没有作品。</p>;
  return projects.map(({name, description, platform, url, cover}, i) =>
    <a className={'project-card' + (i % 2 ? ' project-blue' : '')} key={i} href={url} target="_blank" rel="noopener noreferrer">
      <div className="project-art"><img src={cover} width="460" height="215" alt={name + '封面'} loading="lazy" decoding="async" referrerPolicy="no-referrer"/>
        {platform && <span className="project-platform">{platform} ↗</span>}</div>
      <div className="project-copy"><h3>{name}</h3><p>{description}</p></div>
    </a>
  );
}

function ProfileCards({profile}) {
  if (!profile) return <Unavailable name="个人资料" path="/"/>;
  const dotColors = ['', ' violet', ' blue'];
  return <>
    <section className="profile-card panel">
      <img src={profile.avatar} width="76" height="76" alt={profile.name + '的头像'} decoding="async" referrerPolicy="no-referrer"/>
      <h2>{profile.name}</h2><p>{profile.bio}</p>
      <div className="profile-tags">{profile.tags.map((tag,i) => <span key={i}>{tag}</span>)}</div>
      <a className="text-link" href="/about">关于我 ↗</a>
    </section>
    <section className="side-note panel"><h3>{profile.learningTitle}</h3>
      <ul>{profile.learning.map((text,i) => <li key={i}><span aria-hidden="true" className={'status-dot' + dotColors[i % 3]}/> {text}</li>)}</ul>
    </section>
  </>;
}

export default function Home({posts, profile, projects, comments, failure}) {
  if (failure) return <PageFailure failure={failure} path="/"/>;
  return <Page path="/" title={siteName} description="小涵 Naiwenel 的个人博客：独立游戏开发、日常与作品。" hasComments>
    <section className="hero"><div className="hero-copy">
      <p className="site-address"><span aria-hidden="true"/> NAIWENEL.COM</p>
      <h1><span className="hero-name">小涵Naiwenel <span className="latin-name">の个人网站</span></span><span className="hero-subtitle">这里是小涵，希望你天天开心哦~</span></h1>
      <p className="hero-desc">如果可以的话请关注一下我们的作品吧~</p>
      <div className="hero-actions"><a className="button primary" href="/blog">博客列表 <span aria-hidden="true">↗</span></a><a className="text-link" href="#projects">我的作品 <span aria-hidden="true">↓</span></a></div>
      <p className="hero-note">以一灯燃百千灯，直至万灯皆明。</p>
    </div></section>
    <nav className="home-index" aria-label="首页内容">
      <a href="#latest"><span>01</span> 最新文章 <span aria-hidden="true">↓</span></a>
      <a href="#projects"><span>02</span> 项目及作品 <span aria-hidden="true">↓</span></a>
      <a href="#comments"><span>03</span> 留言板 <span aria-hidden="true">↓</span></a>
    </nav>
    <div className="home-grid"><div className="home-main">
      <section id="latest"><div className="section-heading"><div><h2>最新文章</h2></div><a className="text-link" href="/blog">博客列表 ↗</a></div>
        <div className="post-list">{posts === null ? <Unavailable name="文章" path="/"/> : <PostCards posts={posts}/>}</div>
      </section>
      <section id="projects" className="projects-section"><div className="section-heading"><div><h2>项目及作品</h2></div></div>
        <div className="project-grid"><ProjectCards projects={projects}/></div>
      </section>
    </div><aside className="sidebar" aria-label="关于小涵">
      <ProfileCards profile={profile}/>
      <a className="support-card" href="/donate"><span aria-hidden="true">♡</span><div><strong>赞助作者</strong><p>请支持我制作开源项目谢谢~</p></div></a>
    </aside></div>
    <Comments postId="index" comments={comments}/>
  </Page>;
}
