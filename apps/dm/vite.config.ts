import { THEME_COLOR_DARK, THEME_COLOR_LIGHT, THEME_INIT_SCRIPT } from '@dimensiondev/utils/resolveIsDarkMode';
import { lingui } from '@lingui/vite-plugin';
import svgrJsx from '@svgr/plugin-jsx';
import svgrSvgo from '@svgr/plugin-svgo';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import svgr from 'vite-plugin-svgr';
import viteTsconfigPaths from 'vite-tsconfig-paths';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '/dm-iframe';

/**
 * Injects the canonical pre-paint theme script into <head>, in both dev and build. The class has
 * to be on <html> before the first paint or every `dark:` variant renders light; injecting it
 * from the shared package here beats hand-copying it into index.html, which cannot import.
 *
 * The style tag paints the themed page background before any stylesheet arrives — in dev Vite
 * ships CSS through JS modules, so without it the iframe's first paint is the UA's white canvas
 * (a visible flash over the host's dark page). The hexes are the `--color-bottom` token values,
 * shared with the theme-color constants; the real tokens take over as soon as globals.css lands.
 */
const themeInit: Plugin = {
    name: 'dm-theme-init',
    transformIndexHtml: () => [
        { tag: 'script', children: THEME_INIT_SCRIPT, injectTo: 'head-prepend' },
        {
            tag: 'style',
            children: `html{background-color:${THEME_COLOR_LIGHT}}html.dark{background-color:${THEME_COLOR_DARK}}`,
            injectTo: 'head-prepend',
        },
    ],
};

export default defineConfig({
    base: BASE_PATH,
    // Expose NEXT_PUBLIC_* and VITE_* env vars to client via import.meta.env
    envPrefix: ['NEXT_PUBLIC_', 'VITE_'],
    server: {
        port: 3003,
        strictPort: true,
        hmr: {
            // When running behind the apps/web Next.js proxy the iframe is served through
            // the rewrite, but HMR still has to connect to this Vite dev server directly.
            host: 'localhost',
            port: 3003,
            clientPort: 3003,
        },
        cors: true,
    },
    plugins: [
        themeInit,
        viteTsconfigPaths(),
        tanstackRouter({
            target: 'react',
            routesDirectory: 'src/routes',
            generatedRouteTree: 'src/routeTree.gen.ts',
            autoCodeSplitting: true,
        }),
        react({
            babel: {
                plugins: ['macros', 'babel-plugin-react-compiler'],
            },
        }),
        lingui(),
        svgr({
            svgrOptions: {
                ref: true,
                plugins: [svgrSvgo, svgrJsx],
                svgoConfig: {
                    // SVGO v4 preset-default no longer runs removeViewBox.
                    plugins: ['preset-default', 'prefixIds'],
                },
            },
            include: '**/*.svg',
        }),
    ],
    resolve: {
        // - @lingui/*: pnpm forks @lingui/react and @lingui/core into peer-distinct physical
        //   copies (apps/dm vs packages/ui). Without deduping, a <Trans> rendered by
        //   @dimensiondev/ui reads a different LinguiContext than this app's I18nProvider
        //   and throws "Trans rendered without I18nProvider".
        // - react/react-dom: SVGR turns @dimensiondev/assets/*.svg into components that
        //   import react, but that package has no react of its own and pnpm's strict layout
        //   leaves nothing to resolve from packages/assets/. Deduping resolves these from
        //   this app's node_modules instead.
        dedupe: ['@lingui/core', '@lingui/react', 'react', 'react-dom'],
    },
});
