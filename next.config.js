/** @type {import('next').NextConfig} */
const isProdExport = process.env.NODE_ENV === 'production' || process.env.NEXT_EXPORT === '1'

const nextConfig = {
  reactStrictMode: true,
  ...(isProdExport ? { output: 'export' } : {}),
  outputFileTracingRoot: __dirname,
  images: {
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
  },
  ...(process.env.NEXT_BUILD_CPUS
    ? { experimental: { cpus: Number(process.env.NEXT_BUILD_CPUS), workerThreads: false } }
    : {}),
}

module.exports = nextConfig
