import { configureExceptionTracker, initGlobalErrorHandlers } from '@dimensiondev/exception-tracker';
import { bom } from '@dimensiondev/utils/bom';

import type { CampaignApp } from '#/app/createCampaignApp.js';

const initialized = new WeakSet<CampaignApp>();

/**
 * Configures the exception tracker and its global handlers once per app.
 *
 * `enabled` is hostname-based, not build-env-based: every environment embeds the same standalone
 * build, so the project's own `NEXT_PUBLIC_VERCEL_ENV` cannot say where the code is running —
 * inside the iframe the origin is the embedding host, the same signal `getFireflyApiUrl()` uses.
 */
export function initCampaignExceptionTracker(app: CampaignApp): void {
    if (initialized.has(app)) return;
    initialized.add(app);

    configureExceptionTracker({
        enabled: isEnabled(app),
        ignoredErrors: ['[iframe-bridge]', 'Window load timeout', 'No firefly state found in local storage'],
        // Breadcrumbs: record what the user did immediately before an error.
        breadcrumbs: {
            enabled: true,
            max: 50,
            autoFetch: true,
            autoXhr: true,
            autoConsole: true,
            autoClick: false,
        },
        // IMG/etc load failures are poster URLs — noise. Chunk failures are real.
        reportResourceLoadErrors: false,
        reportChunkResourceErrors: true,
        getClient: () => {
            const hostname = bom.location?.hostname ?? '';
            return {
                environment: resolveEnvironment(app, hostname),
                vercelEnvironment: app.vercelEnv,
                // Always same-origin: sendBeacon cannot cross origins without CORS the tracker does
                // not give. Embedded on firefly.social the beacon rides the apps/web rewrite onto its
                // own forward route; on the standalone domain it hits this app's route under the basePath.
                beaconUrl: app.isProductionSessionHost(hostname)
                    ? '/api/beacon/exceptions'
                    : `${app.basePath}/api/beacon/exceptions`,
                serviceName: app.serviceName,
                getUrls: () => ({
                    // The Firefly web origin matching where this app is running.
                    rootUrl: app.getFireflyWebOrigin(),
                    // The actual serving origin — distinguishes embedded from standalone reports.
                    siteUrl: bom.location?.origin,
                }),
                getBom: () => ({
                    navigator: bom.navigator ?? null,
                    location: bom.location ?? null,
                    window: bom.window as (Window & Record<string, unknown>) | null,
                }),
            };
        },
    });
    initGlobalErrorHandlers();
}

/** Prod hosts report; anywhere else only with the `?exceptions=1` QA override. */
function isEnabled(app: CampaignApp): boolean {
    if (typeof window === 'undefined') return false;
    if (app.isProductionHost(window.location.hostname)) return true;
    return new URLSearchParams(window.location.search).get('exceptions') === '1';
}

function resolveEnvironment(app: CampaignApp, hostname: string): string {
    if (app.isProductionHost(hostname)) return 'production';
    if (hostname === 'staging.firefly.social' || hostname === 'canary.firefly.social') return 'staging';
    return 'development';
}
