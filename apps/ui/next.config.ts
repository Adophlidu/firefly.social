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
        // packages/ui components (rendered live here) may use <Trans>/t from
        // @lingui/*/macro — same plugin as apps/web, so the macro transform
        // applies to package source too, not just this app's own files.
        // stripNonEssentialFields: false keeps the source message text inline
        // on the compiled call (apps/web strips it in prod for bundle size,
        // since it always ships a real compiled catalog) — this catalog app
        // has no compiled catalog of its own, so it relies on that inline
        // text as the fallback when a message id isn't found.
        swcPlugins: [['@lingui/swc-plugin', { stripNonEssentialFields: false }]],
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
