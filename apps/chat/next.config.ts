import type { NextConfig } from 'next';

// The raw, embeddable target — same convention as apps/wallet's /wallet-iframe.
// apps/web's own /chat page wraps this in an <iframe src="/chat-iframe">, keeping
// its sidebar chrome; any other product can iframe this path directly too. Also
// reachable as a direct top-level navigation (reverse-proxied in staging/canary/
// production — see apps/web/.next-config/rewrite.config.json).
const config: NextConfig = {
    basePath: '/chat-iframe',
    reactStrictMode: true,
    productionBrowserSourceMaps: false,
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
    },
};

export default config;
