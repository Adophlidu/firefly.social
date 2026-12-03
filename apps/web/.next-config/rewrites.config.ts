import { existsSync, readFileSync } from 'fs';
import type { NextConfig } from 'next';
import { resolve } from 'path';

type DeploymentTier = 'production' | 'canary' | 'staging';

function getDeploymentTier(): DeploymentTier {
    if (process.env.VERCEL_ENV === 'production') return 'production';
    if (process.env.VERCEL_GIT_COMMIT_REF?.startsWith('bump-version-')) return 'canary';
    return 'staging';
}

// Hosts a wallet override may point at: Vercel deployment and branch URLs, and our own domains.
const WALLET_ORIGIN_HOSTS = [/\.vercel\.app$/, /^firefly\.social$/, /\.firefly\.social$/];

// PREVIEW_WALLET_ORIGIN lets a web Preview embed another wallet deployment, usually the wallet's
// branch alias for the same feature branch. Set it on the web project as a Preview env var scoped
// to that branch, then redeploy the web Preview; it is ignored on canary and production.
function getPreviewWalletOrigin(tier: DeploymentTier): string | undefined {
    const value = process.env.PREVIEW_WALLET_ORIGIN?.trim();
    if (!value || tier !== 'staging') return;

    let url: URL;
    try {
        url = new URL(value);
    } catch {
        throw new Error(`[rewrites.config] PREVIEW_WALLET_ORIGIN is not a valid URL: "${value}"`);
    }
    if (url.protocol !== 'https:' || !WALLET_ORIGIN_HOSTS.some((pattern) => pattern.test(url.hostname))) {
        throw new Error(
            `[rewrites.config] PREVIEW_WALLET_ORIGIN must be an https URL on *.vercel.app or *.firefly.social: "${value}"`,
        );
    }
    return url.origin;
}

export const rewritesConfig: NonNullable<NextConfig['rewrites']> = async () => {
    const tier = getDeploymentTier();
    const rules: Array<{ source: string; destination: string }> = [];

    // Route table from rewrite.config.json — maps path prefixes to full per-environment destination URLs.
    // Format: { "/path": { "staging": "https://host/path", "canary": "https://host/path/", ... } }
    // Destinations include the full path and trailing slash as required by the target app.
    let proxyRoutes: Record<string, Record<DeploymentTier, string>>;
    try {
        proxyRoutes = JSON.parse(readFileSync(resolve(import.meta.dirname, 'rewrite.config.json'), 'utf-8'));
    } catch (err) {
        throw new Error(`[rewrites.config] Failed to parse rewrite.config.json: ${err}`);
    }

    const routes = new Map<string, string>();
    for (const [path, destinations] of Object.entries(proxyRoutes)) {
        const destination = destinations[tier];
        if (!destination) {
            throw new Error(
                `[rewrites.config] Missing "${tier}" destination for path "${path}" in rewrite.config.json`,
            );
        }
        routes.set(path, destination);
    }

    const walletOrigin = getPreviewWalletOrigin(tier);
    if (walletOrigin) {
        routes.set('/wallet-iframe', `${walletOrigin}/wallet-iframe/`);
        routes.set('/perp-kline-chart', `${walletOrigin}/wallet-iframe/perp-kline-chart`);
    }

    // Local-dev overrides from .next-config/rewrite.config.dev.json (git-ignored).
    // Format: { "/path": "http://localhost:PORT/path" } — full destination URL for the paths you want to override.
    const devConfigPath = resolve(import.meta.dirname, 'rewrite.config.dev.json');
    if (existsSync(devConfigPath)) {
        const devOverrides: Record<string, string> = JSON.parse(readFileSync(devConfigPath, 'utf-8'));
        for (const [path, destination] of Object.entries(devOverrides)) {
            routes.set(path, destination);
        }
    }

    for (const [path, destination] of routes) {
        const base = destination.replace(/\/$/, '');
        rules.push({ source: path, destination }, { source: `${path}/:path*`, destination: `${base}/:path*` });
    }

    // beforeFiles, not the default afterFiles array: apps/web's [locale] segment
    // matches any first path part, including `ui`. On Vercel, App Router RSC
    // prefetches (`?_rsc=…`, next-router-segment-prefetch) for those proxied
    // paths were 404ing on staging.firefly.social even though the same URL
    // returned 200 on the UI host and a full document navigation worked.
    // afterFiles runs after the filesystem check and can lose to that
    // dynamic match / the segment-prefetch router; beforeFiles rewrites
    // /ui, /chat-iframe, and the other rewrite.config.json prefixes first.
    return { beforeFiles: rules };
};
