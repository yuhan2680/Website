import assert from 'node:assert/strict';

// Check the deployed HTML before any browser JavaScript runs.
const origin = new URL(process.argv[2]).origin;
async function get(path, status = 200) {
  const response = await fetch(new URL(path, origin), {
    redirect: 'manual', signal: AbortSignal.timeout(20000)
  });
  assert.equal(response.status, status, path);
  return response;
}

async function page(path, marker, status = 200) {
  const response = await get(path, status);
  assert.match(response.headers.get('content-type') || '', /text\/html/, path);
  const document = await response.text();
  assert.match(document, /id="__next"/, path);
  const html = document.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  assert.match(html, marker, path);
  return html;
}

const archive = await page('/blog', /id="articleArchive"/);
const home = await page('/', /id="projects"/);
assert.match(home, /id="commentList"/);
await page('/about', /class="about-photo"/);
await page('/friendlinks', /class="friend-info panel"/);
await page('/donate', /class="donate-grid"/);
const emptySearch = await page('/blog?q=ssr-check-no-matching-post-78190', /id="archiveStatus"/);
assert.doesNotMatch(emptySearch, /class="post-card"/);

const index = await (await get('/api/posts')).json();
if (index.items.length) {
  const path = '/posts/' + index.items[0].slug;
  assert.ok(archive.includes('href="' + path + '"'), 'published post missing in archive HTML');
  await page(path, /class="article-content"/);
  const legacy = await get(path + '.html', 301);
  assert.equal(new URL(legacy.headers.get('location'), origin).pathname, path);
}
assert.ok(Array.isArray(await (await get('/api/comments?post=index&limit=1')).json()));
assert.match(await (await get('/rss.xml')).text(), /<rss\b/);
assert.match(await (await get('/sitemap.xml')).text(), /<urlset\b/);
await page('/ssr-check-missing-page-78190', /页面不存在/, 404);
assert.match((await get('/assets/js/theme.js')).headers.get('content-type') || '', /javascript/);
console.log('Verified SSR pages, search, comments, feeds, legacy URLs and 404 on ' + origin);
