import {authenticateAdmin,requireMutation} from './auth.js';
import {reportUnavailable} from './service-errors.js';
import {HttpError,json,html,readJson,escape,securityHeaders} from './http.js';
import {database,listPosts,categories,getPost,savePost,queryOptions} from './posts.js';
import {renderHome,renderAbout,renderDonations,renderArchive,renderPost,renderPage,postCards,pagination,renderFeed,renderSitemap,renderFriendlinks} from './render.js';
import {renderMarkdown} from './markdown.js';
import {admin,friendAdmin,profileAdmin,donationAdmin,projectAdmin} from './generated/templates.js';
import {getProfile,saveProfile} from './profile.js';
import {getDonations,saveDonations} from './donations.js';
import {getProjects,saveProjects} from './projects.js';
import {friendDatabase,listFriendlinks,getFriendlink,saveFriendlink} from './friendlinks.js';
import {uploadImage,serveImage} from './media.js';
import {onRequest as comments} from '../functions/api/comments.js';
import {moveComment} from './admin-comments.js';

import {adminHeaders} from '../src/next-admin-headers.js';
const editors=new Map([
  ['profile',{page:profileAdmin,get:getProfile,save:saveProfile}],
  ['donations',{page:donationAdmin,get:getDonations,save:saveDonations}],
  ['projects',{page:projectAdmin,get:getProjects,save:saveProjects}]
]);

export function createHandler({authenticate=authenticateAdmin}={}) {
  return async function handle(request,env) {
    const url=new URL(request.url), path=url.pathname;
    const isAdmin=path==='/admin'||path==='/admin.html'||path.startsWith('/admin/');
    const api=path.startsWith('/api/')||path.startsWith('/admin/api/');
    try {
      if(path==='/api/comments')return comments({request,env});
      if(isAdmin) {
        const user=await authenticate(request,env);
        if(!['GET','HEAD'].includes(request.method))requireMutation(request,user);
        if(['/admin','/admin/','/admin.html'].includes(path)&&['GET','HEAD'].includes(request.method))return html(request.method==='HEAD'?'':admin,200,adminHeaders);
        if(['/admin/friendlinks','/admin/friendlinks/'].includes(path)&&['GET','HEAD'].includes(request.method))return html(request.method==='HEAD'?'':friendAdmin,200,adminHeaders);
        const editor=editors.get(path.replace(/\/$/,'').slice('/admin/'.length));
        if(editor&&['GET','HEAD'].includes(request.method)) {
          return html(request.method==='HEAD'?'':editor.page,200,adminHeaders);
        }
        const settingKey=path.startsWith('/admin/api/')?path.slice('/admin/api/'.length):'';
        const setting=editors.get(settingKey);
        if(setting) {
          let value;
          if(request.method==='GET') value=await setting.get(env);
          else if(request.method==='PUT') value=await setting.save(env,await readJson(request));
          else throw new HttpError(405,'方法不允许');
          return json({ok:true,[settingKey]:value},200,adminHeaders);
        }
        if(path==='/admin/api/session'&&request.method==='GET')return json({ok:true,user:{email:user.email},csrf:user.csrf},200,adminHeaders);
        const comment = path.match(/^\/admin\/api\/comments\/([^/]+)$/);
        if (comment) {
          if (!['DELETE','PUT'].includes(request.method)) throw new HttpError(405,'方法不允许');
          await moveComment(env.blog_comments, comment[1], request.method === 'PUT');
          return json({ok:true},200,adminHeaders);
        }
        if(path==='/admin/api/media') {
          if(request.method!=='POST')throw new HttpError(405,'方法不允许');
          return json({ok:true,image:await uploadImage(request,env)},201,adminHeaders);
        }
        if(path==='/admin/api/preview'&&request.method==='POST') {
          const input=await readJson(request);
          if(typeof input.markdown!=='string'||input.markdown.length>100000)throw new HttpError(400,'正文长度无效');
          return json({ok:true,html:renderMarkdown(input.markdown)},200,adminHeaders);
        }
        if(path==='/admin/api/friendlinks'||path.startsWith('/admin/api/friendlinks/')) {
          const db=await friendDatabase(env);
          if(path==='/admin/api/friendlinks/export'&&request.method==='GET')return json({version:1,exported_at:new Date().toISOString(),friendlinks:await listFriendlinks(db,{status:'all'})},200,{...adminHeaders,'Content-Disposition':'attachment; filename="friendlinks.json"'});
          if(path==='/admin/api/friendlinks') {
            if(request.method==='GET')return json({ok:true,items:await listFriendlinks(db,{status:url.searchParams.get('status')||'active',q:url.searchParams.get('q')||''})},200,adminHeaders);
            if(request.method==='POST')return json({ok:true,friendlink:await saveFriendlink(db,await readJson(request,16384))},201,adminHeaders);
            throw new HttpError(405,'方法不允许');
          }
          const match=path.match(/^\/admin\/api\/friendlinks\/([a-zA-Z0-9_-]{1,64})$/);
          if(!match)throw new HttpError(404,'页面不存在');
          if(request.method==='GET') {
            const friendlink=await getFriendlink(db,match[1]);
            if(!friendlink)throw new HttpError(404,'友情链接不存在');
            return json({ok:true,friendlink},200,adminHeaders);
          }
          if(request.method==='PUT')return json({ok:true,friendlink:await saveFriendlink(db,await readJson(request,16384),match[1])},200,adminHeaders);
          throw new HttpError(405,'方法不允许');
        }
        const db=await database(env);
        if(path==='/admin/api/export'&&request.method==='GET') {
          const posts=await db.prepare('SELECT * FROM posts ORDER BY created_at,id').all();
          return json({version:1,exported_at:new Date().toISOString(),posts:posts.results},200,{...adminHeaders,'Content-Disposition':`attachment; filename="blog-${new Date().toISOString().slice(0,10)}.json"`});
        }
        if(path==='/admin/api/posts') {
          if(request.method==='GET')return json({ok:true,...await listPosts(db,queryOptions(url,true)),categories:await categories(db)},200,adminHeaders);
          if(request.method==='POST')return json({ok:true,post:await savePost(db,await readJson(request))},201,adminHeaders);
          throw new HttpError(405,'方法不允许');
        }
        const match=path.match(/^\/admin\/api\/posts\/([a-zA-Z0-9_-]{1,64})$/);
        if(match) {
          if(request.method==='GET') {
            const post=await getPost(db,match[1],true);
            if(!post)throw new HttpError(404,'文章不存在');
            return json({ok:true,post},200,adminHeaders);
          }
          if(request.method==='PUT')return json({ok:true,post:await savePost(db,await readJson(request),match[1])},200,adminHeaders);
          throw new HttpError(405,'方法不允许');
        }
        throw new HttpError(404,'页面不存在');
      }
      if(!['GET','HEAD'].includes(request.method))throw new HttpError(405,'方法不允许');
      if(path.startsWith('/media/'))return await serveImage(request,env);
      const canonical={'/index.html':'/','/blog.html':'/blog','/blog/':'/blog','/friendlinks.html':'/friendlinks','/friendlinks/':'/friendlinks','/about.html':'/about','/about/':'/about','/donate.html':'/donate','/donate/':'/donate'}[path];
      if(canonical)return new Response(null,{status:301,headers:{...securityHeaders,Location:canonical+url.search}});
      if(path==='/posts/post_style.css')return env.ASSETS.fetch(request);
      const dynamic=path==='/'||path==='/blog'||path==='/about'||path==='/donate'||path==='/friendlinks'||path==='/api/posts'||path.startsWith('/posts/')||path==='/rss.xml'||path==='/sitemap.xml';
      if(!dynamic)return env.ASSETS.fetch(request);
      let response;
      if(path==='/') {
        async function readSection(area, read) {
          try { return await read; }
          catch(error) {
            reportUnavailable(request, area, error);
            return null;
          }
        }
        const [posts,profile,projects]=await Promise.all([
          readSection('home.posts',database(env).then(db=>listPosts(db,{limit:3}))),
          readSection('home.profile',getProfile(env)),
          readSection('home.projects',getProjects(env))
        ]);
        const degraded=posts===null||profile===null||projects===null;
        const content=renderHome(posts===null?null:posts.items,profile,projects===null?null:projects.items);
        response=degraded?html(content,503,{'X-Robots-Tag':'noindex'}):html(content);
      } else if(path==='/about') response=html(renderAbout(await getProfile(env)));
      else if(path==='/donate') response=html(renderDonations((await getDonations(env)).items));
      else if(path==='/friendlinks') {
        const [links,profile]=await Promise.all([friendDatabase(env).then(db=>listFriendlinks(db)),getProfile(env)]);
        response=html(renderFriendlinks(links,undefined,profile.avatar,url.origin));
      }
      else if(path==='/blog'||path==='/api/posts') {
        const db=await database(env);
        const options=queryOptions(url), result=await listPosts(db,options);
        if(path==='/api/posts')response=json({...result,html:postCards(result.items),pagination:pagination(result,options)});
        else response=html(renderArchive(result,options,await categories(db)));
      } else if(path==='/rss.xml'||path==='/sitemap.xml') {
        const db=await database(env);
        const posts=(await db.prepare("SELECT id,slug,title,excerpt,category,published_at,updated_at,rss_guid FROM posts WHERE status='published' ORDER BY published_at DESC,id DESC").all()).results;
        response=new Response(path==='/rss.xml'?renderFeed(posts):renderSitemap(posts),{headers:{...securityHeaders,'Content-Type':path==='/rss.xml'?'application/rss+xml; charset=utf-8':'application/xml; charset=utf-8'}});
      } else {
        const match=path.match(/^\/posts\/([a-z0-9][a-z0-9_-]{0,63})(\.html)?\/?$/);
        if(!match)throw new HttpError(404,'文章不存在');
        const db=await database(env);
        const post=await getPost(db,match[1]);
        if(!post)throw new HttpError(404,'文章不存在或尚未发布');
        if(path!=='/posts/'+post.slug)return new Response(null,{status:301,headers:{...securityHeaders,Location:'/posts/'+post.slug}});
        const neighbors=[];
        for(const [operator,sort,direction] of [['>','ASC','更新一篇'],['<','DESC','更早一篇']]) {
          const result=await db.prepare(`SELECT slug,title FROM posts WHERE status='published' AND (published_at ${operator} ? OR (published_at = ? AND id ${operator} ?)) ORDER BY published_at ${sort},id ${sort} LIMIT 1`).bind(post.published_at,post.published_at,post.id).all();
          if(result.results[0])neighbors.push({...result.results[0],direction});
        }
        response=html(renderPost(post,neighbors));
      }
      if(url.hostname.endsWith('.pages.dev'))response.headers.set('X-Robots-Tag','noindex');
      if(request.method==='HEAD')return new Response(null,{status:response.status,headers:response.headers});
      return response;
    } catch(error) {
      const status=error instanceof HttpError?error.status:503;
      if(status>=500) {
        const section = path.split('/')[1] || 'home';
        const known = ['home','blog','posts','friendlinks','about','donate','api','admin','media','rss.xml','sitemap.xml'];
        reportUnavailable(request, known.includes(section) ? section : 'site', error);
      }
      const message=error instanceof HttpError?error.message:'服务暂时不可用，请稍后重试';
      if(path.startsWith('/media/'))return new Response(request.method==='HEAD'?null:message,{status,headers:{...securityHeaders,'Content-Type':'text/plain; charset=utf-8'}});
      if(api)return json({ok:false,msg:message},status,isAdmin?adminHeaders:{});
      if(isAdmin)return html(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>博客后台</title><link rel="stylesheet" href="/assets/css/admin.css"><main class="login-notice"><h1>博客后台</h1><p>${escape(message)}</p><a href="/admin">重新登录</a> · <a href="/">返回网站</a></main></html>`,status,adminHeaders);
      if(path==='/friendlinks')return html(renderFriendlinks([],'友情链接暂时无法加载，请稍后重试。'),status,{'X-Robots-Tag':'noindex'});
      return html(renderPage(`<section class="empty-page"><h1>${status===404?'没有找到这篇文章':'暂时无法加载'}</h1><p>${escape(message)}</p><a class="text-link" href="/blog">返回博客列表</a></section>`,{title:'文章 · 小涵 Naiwenel',path}),status,{'X-Robots-Tag':'noindex'});
    }
  };
}
export const handleRequest=createHandler();
