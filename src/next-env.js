import { getCloudflareContext } from '@opennextjs/cloudflare';
import { Readable } from 'node:stream';

export async function getRequestEnv() {
  const { env } = await getCloudflareContext({ async: true });
  return env;
}

// Both server-side props and API routes receive a Node IncomingMessage.
// Keep the original host and Origin paired for the existing CSRF checks.
export function webRequest({ req }, pathname) {
  const host = req.headers.host || 'localhost';
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host);
  const url = new URL(local ? 'http://' + host : 'https://' + host);
  const original = new URL(req.url || '/', url);
  url.pathname = pathname || original.pathname;
  url.search = original.search;
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach(item => headers.append(key, item));
    else if (value !== undefined) headers.set(key, value);
  }
  const method = req.method || 'GET';
  const init = { method, headers };
  if (method !== 'GET' && method !== 'HEAD') {
    // OpenNext's IncomingMessage already carries the buffered bytes. Native
    // Node requests in next dev expose the unread HTTP stream instead.
    init.body = req.body instanceof Uint8Array ? req.body : Readable.toWeb(req);
    init.duplex = 'half';
  }
  return new Request(url, init);
}
