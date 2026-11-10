/* eslint-disable no-relative-import-paths/no-relative-import-paths */

import { execSync } from 'child_process';
import { readdirSync } from 'node:fs';
import { createRequire } from 'module';
import type { NextConfig } from 'next';

import { headersConfig } from './.next-config/headers.config';
import { imagesConfig } from './.next-config/images.config';
import { redirectsConfig } from './.next-config/redirects.config';
import { rewritesConfig } from './.next-config/rewrites.config';
import { svgrOptions } from './.next-config/svgrOptions';
import { webpackConfig } from './.next-config/webpack.config';

const require = createRequire(import.meta.url);

/**
 * Worker count for static generation on Vercel.
 *
 * The default is one worker per spare core. A restored `.next/cache` keeps the
 * Turbopack compile small enough for that. Vercel discards an oversized cache,
 * and a cold compile on the 8 GB builder OOMs if those workers start too.
 */
function vercelStaticWorkers(): number | undefined {
    if (!process.env.VERCEL) return undefined;
    // cwd is apps/web (the Vercel root). Next transpiles this file, so a URL
    // relative to import.meta.url would miss the restored cache.
    try {
        if (readdirSync('.next/cache').length > 0) return undefined;
    } catch {
        // Cache directory is absent on a cold build.
    }
    return 1;
}

// pnpm forks @lingui/react / @lingui/core into peer-distinct physical copies — apps/web
// resolves one, packages/ui another. A <Trans> authored in packages/ui then reads a
// different LinguiContext than apps/web's I18nProvider provides, throwing
// "Trans component was rendered without I18nProvider". Pin the bare specifiers to the ESM
// (.mjs) entry on apps/web's copy (via its node_modules symlink) so provider and consumers
// share one module instance. Turbopack's resolveAlias only accepts specifiers or project-
// RELATIVE paths (an absolute path is rejected as a "server relative import"), so we emit
// "./node_modules/<pkg>/<esm target>". @lingui/react/server is apps-web-only and already
// resolves to this copy; @lingui/*/macro are compile-time via swcPlugins. (Webpack — which
// does take absolute paths — uses the absolute variant in .next-config/webpack.config.ts.)
function resolveLinguiEsmRelative(pkg: string): string {
    const dot = require(`${pkg}/package.json`).exports?.['.'];
    const target = ((dot?.import && (dot.import.default ?? dot.import)) ??
        dot?.default ??
        './dist/index.mjs') as string;
    return `./node_modules/${pkg}/${target.replace(/^\.\//, '')}`;
}

const linguiCoreEntry = resolveLinguiEsmRelative('@lingui/core');
const linguiReactEntry = resolveLinguiEsmRelative('@lingui/react');

const config: NextConfig = {
    allowedDevOrigins: ['firefly.social'],
    cacheComponents: true,
    // satori 0.33 loads the harfbuzzjs wasm with a runtime-computed
    // fs.readFileSync(__dirname + 'hb.wasm'), which the output file tracer cannot
    // see, so the serverless bundle ships without it and /api/rp aborts with
    // ENOENT. Trace the wasm in explicitly. (Browsers fetch /wasm/harfbuzz/hb.wasm
    // instead — see the harfbuzzjs patch and public/wasm/harfbuzz/.)
    outputFileTracingIncludes: {
        '/api/rp': [
            './node_modules/harfbuzzjs/hb.wasm',
            // pnpm symlink target: the tracer records realpaths under .pnpm.
            '../../node_modules/.pnpm/harfbuzzjs@0.10.0*/node_modules/harfbuzzjs/hb.wasm',
        ],
    },
    cacheLife: {
        homeFeed: {
            stale: 60,
            revalidate: 60,
            expire: 3_600,
        },
        homeFeedPartial: {
            stale: 30,
            revalidate: 10,
            expire: 60,
        },
    },
    productionBrowserSourceMaps: false,

    // Vercel Skew Protection: pins clients to their deployment so RSC router-state
    // matches the rendering server (fixes E10 parse errors). Undefined off-Vercel.
    deploymentId: process.env.VERCEL_DEPLOYMENT_ID,

    serverExternalPackages: ['@napi-rs/image', 'harfbuzzjs'],

    // `next-auth@4` ships CJS and calls `React.createContext` at
    // module-evaluation time. Under Turbopack (Next 16's default bundler) the
    // CJS→ESM default-export interop for the internal `require("react")` is
    // mis-shaped, so importing `next-auth/react` throws
    // `_react.default.createContext is not a function` in the browser and X
    // login silently fails before reaching the server (FW-8040, regressed by
    // the Next 16.3 bump in PR #9593). Forcing it through the SWC pipeline
    // applies Next's interop so `createContext` resolves. (vercel/next.js#66761)
    transpilePackages: ['next-auth'],

    // Note: we run tsc and eslint in other places
    typescript: {
        ignoreBuildErrors: true,
    },
    logging: {
        fetches: {
            fullUrl: true,
        },
    },
    env: {
        VERSION: require('./package.json').version,
        COMMIT_HASH: execSync('git rev-parse --short HEAD').toString().trim(),
    },
    experimental: {
        ...(vercelStaticWorkers() === 1 ? { cpus: 1 } : {}),
        // Next 16.3 defaults to driving type-checks through the TypeScript CLI
        // (`bin/tsc`), which our `typescript → @typescript/typescript6` npm alias
        // doesn't satisfy in dev. Use the TypeScript API (`lib/typescript.js`)
        // instead — typescript6 provides it, so `next dev` no longer demands a
        // real `typescript` install (and we keep typescript6 so typescript-eslint,
        // which doesn't support TS 7 yet, keeps working).
        useTypeScriptCli: false,
        // On Vercel builds Next auto-enables this flag (hasNextSupport + NEXT_DEPLOYMENT_ID),
        // deferring chunk-URL deployment ids to a runtime env var that is absent in the
        // serverless functions — dynamic pages then emit every chunk twice, once with
        // `?dpl=undefined` (~1.9MB duplicate downloads per cold visit). Forcing it off bakes
        // the id at build time; skew protection (x-nextjs-deployment-id) is unaffected.
        runtimeServerDeploymentId: false,
        // Production builds with Turbopack (Next 16 default bundler). These former
        // webpack-only tunings (cssChunking/inlineCss/esmExternals/webpackBuildWorker/
        // webpackMemoryOptimizations) were already ignored by Turbopack; Next 16.3+ rejects
        // them at build time, so they're removed. webpack: webpackConfig below stays (harmless
        // under Turbopack; only consulted for a `--webpack` build).
        scrollRestoration: true,
        serverSourceMaps: false,
        // @lingui/swc-plugin 6.7.x is the line built for the swc_core Next 16.4 bundles (6.6 and
        // below target 16.3). Catalogs are compiled by @lingui/cli 6, so the default v6 ids match.
        swcPlugins: [['@lingui/swc-plugin', {}]],
        serverActions: {
            bodySizeLimit: '80mb',
        },
    },
    images: imagesConfig,
    redirects: redirectsConfig,
    rewrites: rewritesConfig,
    headers: headersConfig,
    webpack: webpackConfig,
    turbopack: {
        // pnpm forks @lingui/react / @lingui/core into peer-distinct physical copies
        // (apps/web resolves one, packages/ui another). Without this, a <Trans>
        // authored in packages/ui reads a different LinguiContext than apps/web's
        // I18nProvider provides -> "Trans component was rendered without I18nProvider".
        // Pin every resolution to apps/web's copy so provider and consumers share one
        // module instance. (/macro imports are compile-time via swcPlugins, not runtime.)
        resolveAlias: {
            '@lingui/core': linguiCoreEntry,
            '@lingui/react': linguiReactEntry,
            // satori 0.33 depends on harfbuzzjs, whose emscripten preamble statically
            // requires 'fs' in a Node-only branch. The branch never executes in the
            // browser, but client bundles still need the specifier to resolve; alias
            // it to an empty module for browser targets only (Node keeps the real fs).
            fs: { browser: './src/stubs/fs.ts' },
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
