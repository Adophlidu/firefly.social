import type { NextConfig } from 'next';

import { MERGED_GUIDELINES, mergedGuidelinePath } from './src/catalog/merged-guidelines';
import { svgrOptions } from './.next-config/svgrOptions';

const UI_BASE_PATH = '/ui';

/**
 * apps/web rewrites /ui HTML onto firefly.social, but Vercel serves
 * /_next/static/immutable from the *parent* deployment. Turbopack hashes from
 * this app then 404 on staging.firefly.social/ui/_next/.... Point assets at
 * this deployment's origin instead (keep in sync with rewrite.config.json /ui).
 * Empty on local `next dev` so chunks stay on localhost.
 */
function getUiAssetPrefix(): string {
    if (!process.env.VERCEL) return '';

    const tier =
        process.env.VERCEL_ENV === 'production'
            ? 'production'
            : process.env.VERCEL_GIT_COMMIT_REF?.startsWith('bump-version-')
              ? 'canary'
              : 'staging';

    const origins = {
        production: 'https://firefly-social-ui.firefly.social',
        canary: 'https://firefly-social-ui-canary.firefly.social',
        staging: 'https://firefly-social-ui-staging.firefly.social',
    } as const;

    // Include /ui: Next replaces basePath with assetPrefix for /_next URLs, and
    // this host 404s /_next/static/* without the basePath prefix.
    return `${origins[tier]}${UI_BASE_PATH}`;
}

const config: NextConfig = {
    // Served under firefly.social/ui via apps/web/.next-config/rewrite.config.json.
    basePath: UI_BASE_PATH,
    assetPrefix: getUiAssetPrefix(),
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
    // `/<category>/<component>.md` serves the page as Markdown. beforeFiles, because the
    // `[category]/[component]` page would otherwise match `<component>.md` first.
    async rewrites() {
        return {
            beforeFiles: [{ source: '/:category/:component.md', destination: '/md/:category/:component' }],
            afterFiles: [],
            fallback: [],
        };
    },
    // article-excerpt-preview moved out of the `markdown` category into its own
    // `article` category. basePath (/ui) is prepended automatically.
    async redirects() {
        return [
            // Guidelines merged into their component page ("Guidelines" section).
            ...Object.keys(MERGED_GUIDELINES).map((slug) => ({
                source: `/guidelines/${slug}`,
                destination: mergedGuidelinePath(slug)!,
                permanent: true,
            })),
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
            {
                // Entity Hover is a foundation overlay. Chat is one caller.
                source: '/chat/profile-hover',
                destination: '/overlays/entity-hover',
                permanent: true,
            },
            {
                source: '/overlays/profile-hover',
                destination: '/overlays/entity-hover',
                permanent: true,
            },
        ];
    },
};

export default config;
