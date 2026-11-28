import {getAdminProps} from '../../src/next-admin-request.js';
export {default} from '../../src/next-admin-page';

export function getServerSideProps(context) {
  return getAdminProps(context, 'friendlinks');
}
