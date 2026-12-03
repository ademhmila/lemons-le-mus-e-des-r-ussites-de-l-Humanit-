import os from 'node:os';
import type { NextConfig } from 'next';

const isProd = process.env.NODE_ENV === 'production';

function getLocalDevOrigins(): string[] {
  const origins = new Set<string>(['localhost', '127.0.0.1', '172.30.224.1']);
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list ?? []) {
      if (net.address) {
        origins.add(net.address);
      }
    }
  }
  return Array.from(origins);
}

const nextConfig: NextConfig = {
  ...(isProd ? { output: 'export' } : {}),
  allowedDevOrigins: getLocalDevOrigins(),
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
