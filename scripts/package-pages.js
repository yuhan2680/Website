import { cp, lstat, mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const assets = resolve(root, '.open-next/assets');
const bundle = resolve(root, '.open-next/pages-bundle');
const output = resolve(root, 'dist');
const worker = resolve(output, '_worker.js');
if (dirname(output) !== resolve(root) || (await lstat(output).catch(() => null))?.isSymbolicLink()) {
  throw new Error('Unsafe Pages output directory');
}
await rm(output, { recursive: true, force: true });
await mkdir(worker, { recursive: true });

// Public routes, feeds, /_next/data and all admin paths must reach Next.js.
// Only ship the resource directories that are genuinely static.
for (const name of ['_next/static','assets','live2d','posts/post_style.css','robots.txt','_headers','_redirects']) {
  const target = resolve(output,name);
  await mkdir(dirname(target),{recursive:true});
  await cp(resolve(assets,name),target,{recursive:true});
}
await cp(resolve(root, '_routes.json'), resolve(output, '_routes.json'));

// Pages advanced mode expects index.js and the modules imported by that bundle.
await cp(resolve(bundle,'entry.js'), resolve(worker,'index.js'));
for (const entry of await readdir(bundle, { withFileTypes: true })) {
  if (['entry.js','worker.js','README.md'].includes(entry.name) || entry.name.endsWith('.map')) continue;
  await cp(resolve(bundle,entry.name),resolve(worker,entry.name),{recursive:true});
}
console.log('Built Next.js SSR for Cloudflare Pages in dist/');
