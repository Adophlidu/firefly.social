import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const svgrOptions = {
    ref: true,
    svgoConfig: {
        plugins: [
            {
                name: 'preset-default',
                params: {
                    overrides: {
                        // disable plugins
                        removeViewBox: false,
                    },
                },
            },
            'prefixIds',
        ],
    },
};

const nextConfig: NextConfig = {
    basePath: '/lol-worlds-iframe',

    // Type-checking is `pnpm typecheck` (tsgo) at the repo root, not this build — same
    // as apps/web and apps/hotpot (see their next.config.ts for the same setting).
    typescript: {
        ignoreBuildErrors: true,
    },
    experimental: {
        // Turbopack's `useTypeScriptCli` shells out to `typescript/bin/tsc`. The
        // repo-wide `typescript -> @typescript/typescript6` alias (pnpm-workspace.yaml)
        // only ships that binary as `bin/tsc6`, so this crashes dev/build otherwise.
        useTypeScriptCli: false,
    },

    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'media.firefly.land',
                port: '',
                pathname: '/**',
            },
            {
                protocol: 'https',
                hostname: 'polymarket-upload.s3.us-east-2.amazonaws.com',
                port: '',
                pathname: '/**',
            },
        ],
    },
    turbopack: {
        rules: {
            '*.svg': {
                loaders: [
                    {
                        loader: '@svgr/webpack',
                        options: svgrOptions,
                    },
                ],
                as: '*.js',
            },
        },
    },
    webpack: (config) => {
        config.module.rules.push(
            {
                test: /\.svg$/i,
                type: 'asset',
                resourceQuery: /url/, // *.svg?url
            },
            {
                test: /\.svg$/i,
                loader: '@svgr/webpack',
                resourceQuery: { not: [/url/] }, // exclude react component if *.svg?url
                options: svgrOptions,
            },
        );

        return config;
    },
};

export default withNextIntl(nextConfig);
