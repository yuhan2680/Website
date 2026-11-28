import Document, { Html, Head, Main, NextScript } from 'next/document';

export default class SiteDocument extends Document {
  render() {
    const page = this.props.__NEXT_DATA__.page;
    const admin = page === '/admin' || page.startsWith('/admin/');
    return (
      <Html lang="zh-CN">
        <Head>
          {!admin && <script src="/assets/js/theme.js" />}
        </Head>
        <body>
          <Main />
          {!admin && <NextScript />}
        </body>
      </Html>
    );
  }
}
