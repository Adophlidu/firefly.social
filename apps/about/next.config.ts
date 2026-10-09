import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    basePath: '/about',
    async headers() {
        return [
            {
                source: '/about/(.*)?', // Matches all pages
                headers: [
                    {
                        key: 'X-Frame-Options',
                        value: 'DENY',
                    },
                    {
                        key: 'Content-Security-Policy-Report-Only',
                        value: Object.entries({
                            'default-src': ["'self'", 'https:', 'wss:', 'data:', 'blob:'],
                            'script-src': [
                                "'self'",
                                "'unsafe-inline'",
                                "'unsafe-eval'",
                                'www.googletagmanager.com/',
                                '*.vercel-scripts.com',
                                'vercel.live',
                            ],
                            'image-src': ["'self'", 'https:', 'data:', 'blob:'],
                            'style-src': ["'self'", "'unsafe-inline'", 'vercel.live', 'fonts.googleapis.com'],
                            'font-src': ["'self'", 'data:', 'fonts.gstatic.com'],
                            'worker-src': ["'self'", 'blob:'],
                        })
                            .map(([key, value]) => `${key} ${value.join(' ')}`)
                            .join('; '),
                    },
                ],
            },
        ];
    },
    images: {
        unoptimized: true,
    },
    // Type-checking is `pnpm typecheck` at the repo root, same as the other apps.
    typescript: {
        ignoreBuildErrors: true,
    },
    experimental: {
        // The repo-wide `typescript -> @typescript/typescript6` alias has no `bin/tsc`; see apps/hotpot.
        useTypeScriptCli: false,
    },
};

export default nextConfig;
