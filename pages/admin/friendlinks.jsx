import {getAdminProps} from '../../src/next-admin-request.js';
export {default} from '../../src/next-admin-page';

export const config = { unstable_runtimeJS: false };

export function getServerSideProps(context) {
  return getAdminProps(context, 'friendlinks');
}
