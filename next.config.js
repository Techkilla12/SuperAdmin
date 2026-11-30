/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  env: {
    NEXT_PUBLIC_APP_NAME: 'Techkilla SuperAdmin',
  },
}

module.exports = nextConfig
