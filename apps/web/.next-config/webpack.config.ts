/* eslint-disable no-relative-import-paths/no-relative-import-paths */

import { dirname } from 'node:path';

import { createRequire } from 'module';
import type { NextConfig } from 'next';
import { resolve } from 'path';

import { svgrOptions } from './svgrOptions';

const require = createRequire(import.meta.url);

const projectRoot = resolve(import.meta.dirname, '..');

// Same singleton pin as turbopack.resolveAlias in next.config.ts — pnpm forks
// @lingui/react / @lingui/core into peer-distinct copies across apps/web and packages/ui.
// Resolve the ESM (.mjs) entry on apps/web's copy; webpack alias takes a file path.
function resolveLinguiEsm(pkg: string): string {
    const pkgJsonPath = require.resolve(`${pkg}/package.json`);
    const pkgDir = dirname(pkgJsonPath);
    const dot = require(pkgJsonPath).exports?.['.'];
    const target = (dot?.import && (dot.import.default ?? dot.import)) ?? dot?.default ?? './dist/index.mjs';
    return resolve(pkgDir, typeof target === 'string' ? target : './dist/index.mjs');
}

const linguiCoreMjs = resolveLinguiEsm('@lingui/core');
const linguiReactMjs = resolveLinguiEsm('@lingui/react');

export const webpackConfig: NonNullable<NextConfig['webpack']> = (config, context) => {
    if (!config.plugins) config.plugins = [];
    if (!config.module.rules) config.module.rules = [];
    config.output.environment = { asyncFunction: true };

    // Suppress bigint-buffer warning about failed to load bindings
    config.ignoreWarnings = [
        ...(config.ignoreWarnings || []),
        {
            module: /bigint-buffer/,
        },
        /bigint.*Failed to load bindings/,
    ];

    config.plugins.push(
        ...[
            new context.webpack.IgnorePlugin({
                resourceRegExp: /^(lokijs|pino-pretty|encoding)$/,
            }),
        ],
    );

    config.experiments = {
        ...config.experiments,
        backCompat: false,
        asyncWebAssembly: true,
    };

    config.externals = [...(config.externals ?? []), '@napi-rs/image', 'canvas'];

    config.resolve.extensionAlias = {
        ...config.resolve.extensionAlias,
        '.js': ['.js', '.ts', '.tsx'],
        '.mjs': ['.mts', '.mjs'],
    };

    config.resolve.fallback = {
        ...config.resolve.fallback,
        buffer: require.resolve('buffer'),
        perf_hooks: false,
    };

    const parseHTMLServer = resolve(projectRoot, 'src/libs/parseHtml.js');
    const parseHTMLClient = resolve(projectRoot, 'src/libs/parseHtmlNative.js');
    if (!context.isServer) {
        config.resolve.alias[parseHTMLServer] = parseHTMLClient;
    } else {
        config.resolve.alias[parseHTMLClient] = parseHTMLServer;
    }

    const loggerServer = resolve(projectRoot, 'src/libs/Logger.js');
    const loggerClient = resolve(projectRoot, 'src/libs/LoggerNative.js');
    if (!context.isServer) {
        config.resolve.alias[loggerServer] = loggerClient;
    } else {
        config.resolve.alias[loggerClient] = loggerServer;
    }

    // Pin the Lingui singletons to one physical instance (same reason as the
    // turbopack.resolveAlias in next.config.ts — pnpm forks @lingui/react /
    // @lingui/core into peer-distinct copies across apps/web and packages/ui).
    // Trailing `$` = webpack exact-match for the bare specifier; lingui*Mjs is the
    // resolved ESM entry on apps/web's copy (see resolveLinguiEsm above).
    config.resolve.alias['@lingui/core$'] = linguiCoreMjs;
    config.resolve.alias['@lingui/react$'] = linguiReactMjs;

    config.module.rules.push(
        {
            test: /\.svg$/i,
            type: 'asset',
            resourceQuery: /url/, // *.svg?url
            parser: {
                dataUrlCondition: {
                    maxSize: 50 * 1024,
                },
            },
        },
        {
            test: /\.svg$/i,
            exclude: /src\/mask_pkgs/,
            loader: '@svgr/webpack',
            resourceQuery: { not: [/url/] }, // exclude react component if *.svg?url
            options: svgrOptions,
        },
        {
            test: /\.svg$/i,
            include: /src\/mask_pkgs/,
            loader: require.resolve('svgo-loader'),
            options: {
                js2svg: {
                    pretty: false,
                },
            },
            dependency(data: string) {
                if (data === '') return false;
                return true;
            },
            type: 'asset/resource',
        },
    );

    config.optimization.splitChunks = {
        chunks: 'all',
        maxInitialRequests: 10,
    };

    // Opt-in bundle analysis: `ANALYZE=true next build --webpack` emits a self-contained
    // Statoscope report for the client bundle only (server build untouched).
    if (process.env.ANALYZE === 'true' && !context.isServer) {
        const StatoscopeWebpackPlugin = require('@statoscope/webpack-plugin').default;
        config.plugins.push(
            new StatoscopeWebpackPlugin({
                saveReportTo: resolve(projectRoot, '.statoscope/report-[name].html'),
                open: false,
                watchMode: false,
            }),
        );
    }

    return config;
};
