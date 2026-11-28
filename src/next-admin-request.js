import {securityHeaders} from '../server/http.js';
import {reportUnavailable} from '../server/service-errors.js';
import {adminHeaders} from './next-admin-headers.js';
import {readAdminPage} from './next-admin-data.js';
import {getRequestEnv, webRequest} from './next-env.js';

export async function getAdminProps(context, section) {
  const {res} = context;
  for (const [name, value] of Object.entries({...securityHeaders, ...adminHeaders})) res.setHeader(name, value);
  res.setHeader('Cache-Control', 'private, no-store');
  const request = webRequest(context);
  try {
    const result = await readAdminPage(section, request, await getRequestEnv(context));
    res.statusCode = result.status;
    return {props: result.props};
  } catch (error) {
    reportUnavailable(request, 'admin', error);
    res.statusCode = 503;
    return {props: {denied: '后台暂时不可用，请稍后重试。'}};
  }
}
