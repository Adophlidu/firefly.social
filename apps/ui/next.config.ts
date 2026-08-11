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
        // applies to package source too, not just this app's own files. This
        // app has its own compiled catalog (lingui.config.js, extracted from
        // packages/ui/src only — see #9745) so no fallback-text override is
        // needed, matching apps/web's default (stripped) behavior.
        swcPlugins: [['@lingui/swc-plugin', {}]],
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
