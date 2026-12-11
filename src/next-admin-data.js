import {authenticateAdmin} from '../server/auth.js';
import {HttpError} from '../server/http.js';
import {database, listPosts, categories} from '../server/posts.js';
import {friendDatabase, listFriendlinks} from '../server/friendlinks.js';
import {getProfile} from '../server/profile.js';
import {getDonations} from '../server/donations.js';
import {getProjects} from '../server/projects.js';
import {listAdminComments} from '../server/admin-comments.js';
import {reportUnavailable} from '../server/service-errors.js';

const records = {profile: getProfile, projects: getProjects, donations: getDonations};

async function readAdminSection(section, env, request) {
  if (section === 'comments') {
    return listAdminComments(await database(env), new URL(request.url));
  }
  if (section === 'posts') {
    const db = await database(env);
    const [list, options] = await Promise.all([listPosts(db, {status: 'all', limit: 30}), categories(db)]);
    const items = list.items.map(({id, title, status, category, updated_at}) => ({id, title, status, category, updated_at}));
    return {items, total: list.total, limit: list.limit, categories: options};
  }
  if (section === 'friendlinks') {
    const items = await listFriendlinks(await friendDatabase(env));
    return {items: items.map(({id, name, sort_order, url}) => ({id, name, sort_order, url}))};
  }
  return records[section](env);
}

export async function readAdminPage(section, request, env, authenticate = authenticateAdmin) {
  let user;
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') throw new HttpError(405, '方法不允许');
    user = await authenticate(request, env);
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 503;
    if (status >= 500) reportUnavailable(request, 'admin.session', error);
    return {status, props: {denied: error instanceof HttpError ? error.message : '后台暂时不可用，请稍后重试。'}};
  }
  try {
    const data = await readAdminSection(section, env, request);
    return {status: 200, props: {section, account: user.email, data}};
  } catch (error) {
    reportUnavailable(request, 'admin.' + section, error);
    return {status: 503, props: {section, account: user.email, data: null}};
  }
}
