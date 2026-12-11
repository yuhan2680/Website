import Head from 'next/head';
import {assetPaths} from '../server/generated/assets.js';
import {PostEditor, FriendEditor, ConfirmationDialog} from './next-admin-editors';
import {ProfileEditor} from './next-admin-profile';
import {CollectionEditor} from './next-admin-collection';
import {CommentManager} from './next-admin-comments';

const pages = {
  posts: {path: '/admin', name: '文章', title: '文章管理', script: 'admin'},
  comments: {path: '/admin/comments', name: '留言', title: '留言管理', script: 'admin-comments'},
  friendlinks: {path: '/admin/friendlinks', name: '友情链接', title: '友情链接管理', script: 'admin-friendlinks'},
  profile: {path: '/admin/profile', name: '个人资料', title: '个人资料', script: 'admin-profile'},
  projects: {path: '/admin/projects', name: '项目', title: '项目及作品管理', script: 'admin-collections'},
  donations: {path: '/admin/donations', name: '赞助', title: '赞助平台管理', script: 'admin-collections'}
};
const postStates = {draft: '草稿', published: '已发布', trash: '回收站'};

function AdminHeader({section, account}) {
  return <header className="admin-header">
    <a href="/" className="admin-brand"><img src="/assets/images/avatar-logo.jpg" width="30" height="30" alt="" />小涵 <span>内容管理</span></a>
    <nav className="admin-nav" aria-label="后台导航">{Object.entries(pages).map(([key, page]) =>
      <a key={key} href={page.path} aria-current={key === section ? 'page' : undefined}>{page.name}</a>
    )}</nav>
    <div className="account">
      <span id="accountName">{account}</span>
      {section === 'posts' && <a href="/" target="_blank" rel="noopener">查看网站 ↗</a>}
      {section === 'friendlinks' && <a href="/friendlinks" target="_blank" rel="noopener">查看友链 ↗</a>}
      <a href="/cdn-cgi/access/logout">退出</a>
    </div>
  </header>;
}

function ListEditor({section, data}) {
  const posts = section === 'posts';
  const noun = posts ? '文章' : '友链';
  const search = posts ? 'adminSearch' : 'friendSearch';
  const filter = posts ? 'statusFilter' : 'friendFilter';
  const items = data?.items || [];
  return <>
    <div id="globalStatus" className="global-status" role="status" aria-live="polite" />
    <main className="admin-layout">
      <aside className="post-browser" aria-label={pages[section].title}>
        <div className="browser-heading"><h1>{pages[section].name}</h1>
          <button type="button" id={posts ? 'newPost' : 'newFriend'} className="primary" disabled>{posts ? '＋ 写文章' : '＋ 添加友链'}</button>
        </div>
        <label className="sr-only" htmlFor={search}>搜索{noun}</label>
        <input id={search} type="search" placeholder={posts ? '搜索标题或正文' : '搜索名称、网址或简介'} maxLength={100} />
        <label className="sr-only" htmlFor={filter}>{noun}状态</label>
        <select id={filter} defaultValue={posts ? 'all' : 'active'}>
          {posts ? <><option value="all">全部文章</option><option value="draft">草稿</option><option value="published">已发布</option></> : <option value="active">正在显示</option>}
          <option value="trash">回收站</option>
        </select>
        <div id="listError" className="list-error" hidden={Boolean(data)}>
          <p id="listErrorMessage" role="alert">{data ? '' : noun + '列表读取失败，请稍后重试。'}</p>
          <button type="button" id="retryList">重新加载{noun}</button>
        </div>
        <p id={posts ? 'listCount' : 'friendCount'} className="subtle">{data && (posts ? '共 ' + data.total + ' 篇' : '共 ' + items.length + ' 条')}</p>
        <div id={posts ? 'adminPostList' : 'friendList'} data-ssr="true" className="admin-post-list">
          {data && !items.length && <p className="subtle">没有找到{noun}。</p>}
          {items.map(item => <button key={item.id} type="button" data-id={item.id} className="post-item" aria-current="false">
            <strong>{posts ? item.title : item.name}</strong>
            <small>{posts ? postStates[item.status] + ' · ' + item.category + ' · ' + item.updated_at.slice(0, 10)
              : '排序 ' + item.sort_order + ' · ' + item.url}</small>
          </button>)}
        </div>
        {posts && <nav className="list-pagination" aria-label="后台文章分页">
          <button type="button" id="listPrevious" disabled>上一页</button>
          <span id="listPage">{data && ('1 / ' + Math.max(1, Math.ceil(data.total / data.limit)))}</span>
          <button type="button" id="listNext" disabled={!data || data.total <= data.limit}>下一页</button>
        </nav>}
        <a className="export-link" href={posts ? '/admin/api/export' : '/admin/api/friendlinks/export'}>导出{noun}备份 ↓</a>
      </aside>
      {posts ? <PostEditor categories={data?.categories || []} /> : <FriendEditor />}
    </main>
    <ConfirmationDialog />
  </>;
}

function AdminContent({section, data}) {
  if (section === 'comments') return <CommentManager data={data} />;
  if (section === 'profile') return <ProfileEditor profile={data} />;
  if (section === 'donations' || section === 'projects') {
    return <CollectionEditor section={section} record={data} />;
  }
  return <ListEditor section={section} data={data} />;
}

export default function AdminPage({section, account, data, denied}) {
  const page = pages[section];
  return <>
    <Head>
      <title>{(page?.title || '博客后台') + ' · 小涵 Naiwenel'}</title>
      <meta name="robots" content="noindex,nofollow" />
      <link rel="icon" href="/assets/images/avatar-logo.jpg" />
      <link rel="stylesheet" href={assetPaths['/assets/css/admin.css']} />
    </Head>
    {denied ? <main className="login-notice"><h1>博客后台</h1><p>{denied}</p>
      <a href="/admin">重新登录</a> · <a href="/">返回网站</a>
    </main> : <>
      <AdminHeader section={section} account={account} />
      <AdminContent section={section} data={data} />
      <script src={assetPaths['/assets/js/' + page.script + '.js']}
        type={section === 'posts' || section === 'friendlinks' ? undefined : 'module'} defer />
    </>}
  </>;
}
