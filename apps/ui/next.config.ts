import type { NextConfig } from 'next';

import { svgrOptions } from './.next-config/svgrOptions';

const config: NextConfig = {
    // This app is served under firefly.social/ui via a Next.js rewrite configured
    // in apps/web/.next-config/rewrite.config.json (same pattern as /wallet-iframe).
    basePath: '/ui',
    typescript: {
        ignoreBuildErrors: true,
    },
    experimental: {
        // Use the TypeScript API (lib/typescript.js) instead of the CLI — our
        // typescript → @typescript/typescript6 alias provides the API but not the
        // CLI path Next 16.3 checks for. See apps/web/next.config.ts.
        useTypeScriptCli: false,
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
};

export default config;
