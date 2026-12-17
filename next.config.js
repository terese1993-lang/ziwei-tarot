const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
module.exports = {
  turbopack: { root: __dirname }, output: 'export', trailingSlash: true, basePath,
  env: { NEXT_PUBLIC_PINE_DECK: '1', NEXT_PUBLIC_BASE_PATH: basePath },
  transpilePackages: ['lunar-javascript'],
};
