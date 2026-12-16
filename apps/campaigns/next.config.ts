import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
    // Same value as BASE_PATH in src/shared/site.ts and the apps/web rewrite.
    basePath: '/campaigns-iframe',

    // Type-checking is `pnpm typecheck` at the repo root, not this build.
    typescript: {
        ignoreBuildErrors: true,
    },
    experimental: {
        // The repo-wide `typescript -> @typescript/typescript6` alias ships that binary as `bin/tsc6`.
        useTypeScriptCli: false,
    },

    images: {
        remotePatterns: [
            { protocol: 'https', hostname: 'media.firefly.land', pathname: '/**' },
            { protocol: 'https', hostname: 'polymarket-upload.s3.us-east-2.amazonaws.com', pathname: '/**' },
        ],
    },
    turbopack: {
        rules: {
            '*.svg': {
                // `*.svg?url` stays a plain image import.
                condition: { not: { query: '?url' } },
                loaders: [
                    {
                        loader: '@svgr/webpack',
                        options: {
                            ref: true,
                            svgoConfig: {
                                plugins: [
                                    { name: 'preset-default', params: { overrides: { removeViewBox: false } } },
                                    'prefixIds',
                                ],
                            },
                        },
                    },
                ],
                as: '*.js',
            },
        },
    },
};

export default withNextIntl(nextConfig);
