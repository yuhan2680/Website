import {getRequestEnv} from './next-env.js';
import {HttpError, securityHeaders} from '../server/http.js';
import {reportUnavailable} from '../server/service-errors.js';
import {database, getPost, listPosts, latestPublished, categories, queryOptions} from '../server/posts.js';
import {friendDatabase, listFriendlinks} from '../server/friendlinks.js';
import {getProfile} from '../server/profile.js';
import {getProjects} from '../server/projects.js';
import {getDonations} from '../server/donations.js';
import {renderMarkdown} from '../server/markdown.js';
import {readCommentPage} from '../server/comment-page.js';

const primaryOrigin = 'https://naiwenel.com';

function requestOrigin(context) {
  // A local media path should follow the site's deployment, including previews.
  const host = context.req.headers.host || '';
  return /^[a-z0-9.-]+(?::\d+)?$/i.test(host) ? 'https://' + host : primaryOrigin;
}

function markUnavailable(res) {
  res.statusCode = 503;
  res.setHeader('X-Robots-Tag', 'noindex');
}

async function readSection(request, name, operation) {
  try {
    return await operation;
  } catch (error) {
    reportUnavailable(request, name, error);
    return null;
  }
}

function commentPage(env, postId, request) {
  return readSection(request, 'comments.read', readCommentPage(env.blog_comments, postId));
}

async function runPage(context, area, load) {
  const {req, res} = context;
  const request = new Request(new URL(context.resolvedUrl, requestOrigin(context)), {
    headers: {'cf-ray': req.headers['cf-ray'] || ''}
  });
  for (const [name,value] of Object.entries(securityHeaders)) res.setHeader(name,value);
  if (/\.(?:workers|pages)\.dev$/.test(new URL(request.url).hostname)) res.setHeader('X-Robots-Tag','noindex');
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow','GET, HEAD');
      throw new HttpError(405,'方法不允许');
    }
    const env = await getRequestEnv(context);
    return await load({context, env, request});
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 503;
    if (status >= 500) reportUnavailable(request, area, error);
    res.statusCode = status;
    res.setHeader('X-Robots-Tag','noindex');
    return {props: {failure: {status, message: error instanceof HttpError ? error.message : '服务暂时不可用，请稍后重试'}}};
  }
}

function postSummary({slug, title, excerpt, category, published_at}) {
  return {slug, title, excerpt, category, published_at};
}

export function loadHome(context) {
  return runPage(context, 'home', async ({env, request}) => {
    const [posts, profile, projects, comments] = await Promise.all([
      readSection(request, 'home.posts', database(env).then(db => latestPublished(db))),
      readSection(request, 'home.profile', getProfile(env)),
      readSection(request, 'home.projects', getProjects(env)),
      commentPage(env, 'index', request)
    ]);
    if (!posts || !profile || !projects) markUnavailable(context.res);
    return {props: {
      posts: posts ? posts.map(postSummary) : null,
      profile: profile && {
        name:profile.name, bio:profile.bio, avatar:profile.avatar, tags:profile.tags,
        learning:profile.learning, learningTitle:profile.learningTitle
      },
      projects: projects ? projects.items : null, comments
    }};
  });
}

export function loadArchive(context) {
  return runPage(context, 'blog', async ({env, request}) => {
    const options = queryOptions(new URL(request.url));
    const db = await database(env);
    const [result, filters] = await Promise.all([
      listPosts(db, options), readSection(request, 'blog.categories', categories(db))
    ]);
    return {props: {
      posts: result.items.map(postSummary), total:result.total, pages:Math.max(1,Math.ceil(result.total/result.limit)),
      options:{q:options.q,category:options.category,page:options.page}, filters:filters && filters.map(row => row.category)
    }};
  });
}

async function adjacentPosts(db, post) {
  const directions = [['>', 'ASC', '更新一篇'], ['<', 'DESC', '更早一篇']];
  const neighbors = await Promise.all(directions.map(async ([operator, sort, direction]) => {
    const result = await db.prepare(`SELECT slug,title FROM posts WHERE status='published'
      AND (published_at ${operator} ? OR (published_at = ? AND id ${operator} ?))
      ORDER BY published_at ${sort},id ${sort} LIMIT 1`).bind(post.published_at,post.published_at,post.id).all();
    return result.results[0] ? {...result.results[0], direction} : null;
  }));
  return neighbors.filter(Boolean);
}

export function loadArticle(context) {
  return runPage(context, 'article', async ({env, request}) => {
    const match = /^([a-z0-9][a-z0-9_-]{0,63})(\.html)?$/.exec(context.params.slug);
    if (!match) throw new HttpError(404,'文章不存在');
    const db = await database(env);
    const post = await getPost(db, match[1]);
    if (!post) throw new HttpError(404,'文章不存在或尚未发布');
    if (match[2]) return {redirect: {destination:'/posts/' + post.slug, statusCode:301}};
    const [neighbors, comments] = await Promise.all([
      readSection(request, 'article.neighbors', adjacentPosts(db,post)),
      commentPage(env,post.id,request)
    ]);
    return {props: {
      post:{...postSummary(post), id:post.id, html:renderMarkdown(post.markdown), minutes:Math.max(1,Math.ceil(post.markdown.length/400))},
      neighbors, comments
    }};
  });
}

export function loadAbout(context) {
  return runPage(context, 'about', async ({env}) => {
    const {aboutTitle, aboutAvatar, aboutMarkdown, name, bio} = await getProfile(env);
    return {props: {title:aboutTitle, avatar:aboutAvatar, name, bio, html:renderMarkdown(aboutMarkdown)}};
  });
}

export function loadFriends(context) {
  return runPage(context, 'friendlinks', async ({env, request}) => {
    const [links, profile, comments] = await Promise.all([
      readSection(request,'friendlinks.list',friendDatabase(env).then(db => listFriendlinks(db))),
      readSection(request,'friendlinks.profile',getProfile(env)),
      commentPage(env,'friendlinks',request)
    ]);
    if (!links || !profile) markUnavailable(context.res);
    const avatar = profile?.avatar;
    return {props: {
      links: links && links.map(({name, url, avatar, description}) => ({name, url, avatar, description})),
      avatarUrl:avatar ? new URL(avatar,avatar.startsWith('/media/') ? requestOrigin(context) : primaryOrigin).href : null,
      comments
    }};
  });
}

export function loadDonations(context) {
  return runPage(context, 'donate', async ({env, request}) => {
    const [donations, comments] = await Promise.all([
      readSection(request,'donations.list',getDonations(env)),
      commentPage(env,'donate',request)
    ]);
    if (!donations) markUnavailable(context.res);
    return {props: {items:donations ? donations.items : null, comments}};
  });
}
