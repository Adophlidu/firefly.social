import { createRequire } from 'module';
import type { NextConfig } from 'next';

import { svgrOptions } from './.next-config/svgrOptions';
import { buildReportOnlyCsp, CSP_REPORT_GROUP, CSP_REPORT_PATH } from './src/lib/reportOnlyCsp';

const require = createRequire(import.meta.url);

// pnpm forks @lingui/react / @lingui/core into peer-distinct physical copies —
// apps/chat resolves one, packages/ui another. A <Trans> authored in packages/ui
// (MessageActions, ReasoningRow, …) then reads a different LinguiContext than this
// app's own I18nProvider provides, throwing "Trans component was rendered without
// I18nProvider". Pin the bare specifiers to the ESM (.mjs) entry on this app's copy
// so provider and consumers share one module instance. Turbopack's resolveAlias only
// accepts specifiers or project-relative paths, so we emit
// "./node_modules/<pkg>/<esm target>". Mirrors apps/web/next.config.ts exactly.
function resolveLinguiEsmRelative(pkg: string): string {
    const dot = require(`${pkg}/package.json`).exports?.['.'];
    const target = ((dot?.import && (dot.import.default ?? dot.import)) ??
        dot?.default ??
        './dist/index.mjs') as string;
    return `./node_modules/${pkg}/${target.replace(/^\.\//, '')}`;
}

const linguiCoreEntry = resolveLinguiEsmRelative('@lingui/core');
const linguiReactEntry = resolveLinguiEsmRelative('@lingui/react');

// The raw, embeddable target — same convention as apps/wallet's /wallet-iframe.
// apps/web's own /chat page wraps this in an <iframe src="/chat-iframe">, keeping
// its sidebar chrome; any other product can iframe this path directly too. Also
// reachable as a direct top-level navigation (reverse-proxied in staging/canary/
// production — see apps/web/.next-config/rewrite.config.json).
const config: NextConfig = {
    basePath: '/chat-iframe',
    reactStrictMode: true,
    productionBrowserSourceMaps: false,
    // Only same-origin hosts (apps/web /chat, apps/wallet) may frame the chat. Production only:
    // local dev embeds it cross-port, which 'self' would block.
    async headers() {
        if (process.env.NODE_ENV !== 'production') return [];
        const headers = [
            { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
            { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
            // Report-only until the reports show what an enforced connect-src / img-src must allow.
            {
                key: 'Content-Security-Policy-Report-Only',
                value: buildReportOnlyCsp(process.env.NEXT_PUBLIC_EVE_HOST ?? 'https://dev-agent.firefly.land'),
            },
            { key: 'Reporting-Endpoints', value: `${CSP_REPORT_GROUP}="${CSP_REPORT_PATH}"` },
            { key: 'X-Content-Type-Options', value: 'nosniff' },
        ];
        // Pages only: API routes set their own CSP (sandbox-preview downloads). The bare basePath
        // root needs its own entry; `/:path(...)` requires the slash after it.
        return [
            { source: '/', headers },
            { source: '/:path((?!api/).*)', headers },
        ];
    },
    // Type-checking is `pnpm typecheck` (tsgo) at the repo root, not this build — same
    // as apps/web (see its next.config.ts typescript.ignoreBuildErrors).
    typescript: {
        ignoreBuildErrors: true,
    },
    experimental: {
        // Turbopack's `useTypeScriptCli` shells out to `typescript/bin/tsc`. The
        // repo-wide `typescript -> @typescript/typescript6` alias (pnpm-workspace.yaml)
        // only ships that binary as `bin/tsc6`, so this crashes dev/build with "It
        // looks like you're trying to use TypeScript but do not have the required
        // package(s) installed" otherwise. apps/web disables the same flag for the
        // same reason; its own type-checking API path (typescript/lib/typescript.js)
        // resolves through the alias fine either way.
        useTypeScriptCli: false,
        swcPlugins: [['@lingui/swc-plugin', {}]],
    },
    // @dimensiondev/ui (LoadingIcon, NoResultsFallback, …) imports SVGs from
    // @dimensiondev/assets. Same Turbopack SVGR rule as apps/web / apps/ui.
    turbopack: {
        resolveAlias: {
            '@lingui/core': linguiCoreEntry,
            '@lingui/react': linguiReactEntry,
        },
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
