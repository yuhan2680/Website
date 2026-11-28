import { PageFailure } from '../src/next-public.jsx';
import { securityHeaders } from '../server/http.js';

export const config = { unstable_runtimeJS: false };

export function getServerSideProps({ res }) {
  res.statusCode = 404;
  for (const [key, value] of Object.entries(securityHeaders)) res.setHeader(key, value);
  res.setHeader('X-Robots-Tag', 'noindex');
  return { props: {} };
}

export default function MissingPage() {
  return <PageFailure path="/404" failure={{ status: 404, message: '这个地址没有对应的页面。' }} />;
}
