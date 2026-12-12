import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const layout = readFileSync('_layouts/legacy-redirect.html', 'utf8');
const script = layout.match(/<script>([\s\S]*?)<\/script>/)[1];
const aliases = new Map();
for (const name of readdirSync('legacy')) {
  const frontMatter = readFileSync('legacy/' + name, 'utf8');
  const [, path, target] = frontMatter.match(/permalink: (\S+)\s+target: (\S+)/);
  assert.ok(!aliases.has(path));
  aliases.set(path, target);
}

function follow(path, fallback) {
  const link = {href: 'https://naiwenel.com' + fallback};
  let destination;
  runInNewContext(script, {
    URL, document: {getElementById: () => link},
    location: {href: 'https://yuhan2680.github.io/Website/' + path, replace: url => { destination = url; }}
  });
  assert.equal(destination, link.href);
  return destination;
}

test('GitHub Pages links and script-free fallback use the matching public page', () => {
  assert.ok(layout.includes('content="0;url=https://naiwenel.com{{ page.target }}"'));
  for (const path of ['index','index_test','archive/index-test','blog','friendlinks','about','donate','posts/post0','posts/post1','posts/post2','posts/post3']) {
    const target = path.includes('index') ? '/' : '/' + path;
    const fallback = aliases.get('/' + path + '.html');
    assert.equal(fallback, target);
    assert.equal(follow(path + '.html#comments', fallback), 'https://naiwenel.com' + target + '#comments');
  }
  assert.equal(follow('#projects', aliases.get('/index.html')), 'https://naiwenel.com/#projects');
});

test('GitHub Pages preserves public query fields, anchors and dynamic article slugs only', () => {
  const fallback = aliases.get('/404.html');
  assert.equal(follow('posts/new-post_2#comments', fallback), 'https://naiwenel.com/posts/new-post_2#comments');
  assert.equal(follow('blog/?q=game&category=dev&page=2&extra=test', fallback), 'https://naiwenel.com/blog?q=game&category=dev&page=2');
  assert.equal(follow('unknown?url=https://example.org/', fallback), 'https://naiwenel.com/');
});
