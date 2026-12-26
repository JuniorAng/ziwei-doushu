/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ['lunar-javascript'],
  serverExternalPackages: ['pg'],
};

module.exports = nextConfig;
