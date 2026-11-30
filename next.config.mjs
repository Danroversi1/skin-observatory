/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [{ source: '/scenarios', destination: '/budget#scenarios', permanent: false }];
  },
};
export default nextConfig;
