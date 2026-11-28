import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);

function executable(packageName, command) {
  const metadata = require.resolve(packageName + '/package.json');
  return resolve(dirname(metadata), require(metadata).bin[command]);
}

function run(script, ...args) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('scripts/prepare-assets.js');
run(executable('next', 'next'), 'build', '--webpack');
run(executable('@opennextjs/cloudflare', 'opennextjs-cloudflare'), 'build', '--skipNextBuild', '--config', 'wrangler.worker.jsonc');
// workerd cannot run Next's Node module-loader hook. Verify the adapter's
// shim reached the server bundle, including builds from a fresh lockfile.
const metadata = JSON.parse(readFileSync(resolve(root, '.open-next/server-functions/default/handler.mjs.meta.json'), 'utf8'));
for (const {inputs} of Object.values(metadata.outputs)) {
  if (Object.entries(inputs).some(([name, result]) =>
    name.replaceAll('\\', '/').endsWith('/next/dist/server/require-hook.js') && result.bytesInOutput > 0)) {
    throw new Error('OpenNext included the Node-only require hook in the Worker');
  }
}
if (!process.argv.includes('--worker')) {
  run(executable('wrangler', 'wrangler'), 'deploy', '--dry-run', '--config', 'wrangler.worker.jsonc', '--outdir', '.open-next/pages-bundle');
  run('scripts/package-pages.js');
}
