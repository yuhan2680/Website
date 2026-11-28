import Document, { Html, Head, Main, NextScript } from 'next/document';
import {assetPaths} from '../server/generated/assets.js';

export default class SiteDocument extends Document {
  render() {
    const page = this.props.__NEXT_DATA__.page;
    const admin = page === '/admin' || page.startsWith('/admin/');
    return (
      <Html lang="zh-CN">
        <Head>
          {!admin && <script src={assetPaths['/assets/js/theme.js']} />}
        </Head>
        <body>
          <Main />
          {process.env.NODE_ENV === 'development' && !admin && <NextScript />}
        </body>
      </Html>
    );
  }
}
