/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: '/scenarios', destination: '/budget#scenarios', permanent: false },
      { source: '/world-niger', destination: '/world-maghreb', permanent: false },
      { source: '/world-morocco', destination: '/world-maghreb', permanent: false },
      { source: '/in-her-words', destination: '/in-her-words-maghreb', permanent: false },
      { source: '/in-her-words-morocco', destination: '/in-her-words-maghreb', permanent: false },
      { source: '/story', destination: '/story-maghreb', permanent: false },
      { source: '/story-morocco', destination: '/story-maghreb', permanent: false },
      { source: '/casting-morocco', destination: '/casting-maghreb', permanent: false },
    ];
  },
};
export default nextConfig;
