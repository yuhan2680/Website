import { serviceRoute } from '../../src/next-api.js';
export const config = { api: { bodyParser: false } };
export default serviceRoute('/api/comments');
