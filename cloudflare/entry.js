import next from '../.open-next/worker.js';

export * from '../.open-next/worker.js';

// Keep the original body stream for uploads and mutations. Next handles the
// HTML routes, including authenticated admin pages, in this same Worker.
export default {
  async fetch(request, env, ctx) {
    const {pathname} = new URL(request.url);
    if (pathname === '/api/comments' || pathname === '/api/posts' ||
        pathname.startsWith('/admin/api/') || pathname.startsWith('/media/') ||
        pathname === '/rss.xml' || pathname === '/sitemap.xml') {
      const {handleRequest} = await import('../server/app.js');
      return handleRequest(request, env);
    }
    return next.fetch(request, env, ctx);
  }
};
