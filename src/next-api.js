import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { handleRequest } from '../server/app.js';
import { webRequest, getRequestEnv } from './next-env.js';

// Translate only the known API, feed and media routes into the existing
// storage services. Body size, Access identity and revision checks stay there.
export function serviceRoute(path, parameter) {
  return async function handler(req, res) {
    let target = path;
    if (parameter) {
      const parts = req.query[parameter];
      if (!Array.isArray(parts) || !parts.every(part => /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(part))) {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(404).end();
      }
      target += '/' + parts.join('/');
    }
    const request = webRequest({ req }, target);
    const response = await handleRequest(request, await getRequestEnv());
    res.statusCode = response.status;
    response.headers.forEach((value, name) => res.setHeader(name, value));
    if (!response.body || req.method === 'HEAD') return res.end();
    await pipeline(Readable.fromWeb(response.body), res);
  };
}
