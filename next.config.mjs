import { readFileSync } from 'node:fs';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

const oldAssetRedirects = readFileSync(new URL('./_redirects', import.meta.url), 'utf8')
  .split(/\r?\n/)
  .filter(line => line.startsWith('/'))
  .map(line => {
    const [source, destination, code] = line.trim().split(/\s+/);
    return { source, destination, statusCode: Number(code) };
  });

export default async function config(phase) {
  if (phase === 'phase-development-server') {
    await initOpenNextCloudflareForDev({ configPath: 'wrangler.worker.jsonc' });
  }
  return {
    output: 'standalone',
    bundlePagesRouterDependencies: true,
    generateEtags: false,
    poweredByHeader: false,
    images: { unoptimized: true },
    async redirects() {
      return [
        ...oldAssetRedirects,
        { source: '/index.html', destination: '/', statusCode: 301 },
        ...['blog','about','friendlinks','donate','admin'].map(name => ({
          source: '/' + name + '.html', destination: '/' + name, statusCode: 301
        }))
      ];
    },
    async rewrites() {
      return [
        { source: '/admin/api/:path*', destination: '/api/admin/:path*' },
        { source: '/media/:path*', destination: '/api/media/:path*' },
        { source: '/rss.xml', destination: '/api/rss-feed' },
        { source: '/sitemap.xml', destination: '/api/site-map' }
      ];
    }
  };
}
