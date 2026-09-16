import type { NextConfig } from 'next';

const config: NextConfig = {
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                // TODO: replace with a Firefly-hosted asset once the real hero image is ready.
                hostname: 'lh3.googleusercontent.com',
            },
        ],
    },
    // Type-checking is `pnpm typecheck` (tsgo) at the repo root, not this build — same
    // as apps/web and apps/chat (see their next.config.ts for the same setting).
    typescript: {
        ignoreBuildErrors: true,
    },
    experimental: {
        // Turbopack's `useTypeScriptCli` shells out to `typescript/bin/tsc`. The
        // repo-wide `typescript -> @typescript/typescript6` alias (pnpm-workspace.yaml)
        // only ships that binary as `bin/tsc6`, so this crashes dev/build otherwise.
        useTypeScriptCli: false,
    },
};

export default config;
