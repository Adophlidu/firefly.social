import { withMicrofrontends } from '@vercel/microfrontends/next/config';
import type { NextConfig } from 'next';

import { svgrOptions } from './.next-config/svgrOptions';

const config: NextConfig = {
    // Served under firefly.social/ui by the microfrontends group (apps/web/microfrontends.json).
    // withMicrofrontends sets assetPrefix to this app's vc-ap-* prefix.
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
    // article-excerpt-preview moved out of the `markdown` category into its own
    // `article` category. basePath (/ui) is prepended automatically.
    async redirects() {
        return [
            {
                source: '/markdown/article-excerpt-preview',
                destination: '/article/article-excerpt-preview',
                permanent: true,
            },
            {
                // "Accent Colors" folded into the "Snap Element Renderer" entry
                // as its second example.
                source: '/post-links/accent-colors',
                destination: '/post-links/snap-card',
                permanent: true,
            },
            {
                // "Social Entity Cards" split into Social Post and Social Profile.
                source: '/client-tools/social-entity-cards',
                destination: '/client-tools/social-post',
                permanent: true,
            },
        ];
    },
};

export default withMicrofrontends(config);
