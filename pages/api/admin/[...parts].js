import { serviceRoute } from '../../../src/next-api.js';
export const config = { api: { bodyParser: false, responseLimit: false } };
export default serviceRoute('/admin/api', 'parts');
