import {Page, PageFailure} from '../src/next-public';
import {loadAbout} from '../src/next-public-loaders';

export const config = { unstable_runtimeJS: false };

export const getServerSideProps = loadAbout;

export default function About({title, avatar, name, bio, html, failure}) {
  if (failure) return <PageFailure failure={failure} path="/about"/>;
  return <Page title={title + ' · ' + name} description={bio} path="/about">
    <header className="page-intro"><h1>{title}</h1></header>
    <section className="about-layout panel"><div className="about-photo">
      <img src={avatar} width="200" height="200" decoding="async" alt={name + '的头像'} referrerPolicy="no-referrer"/>
    </div><div className="article-content" dangerouslySetInnerHTML={{__html:html}}/></section>
  </Page>;
}
