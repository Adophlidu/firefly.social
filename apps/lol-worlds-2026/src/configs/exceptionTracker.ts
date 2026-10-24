import { envs } from '@dimensiondev/envs/lol-worlds-2026';
import { configureExceptionTracker } from '@dimensiondev/exception-tracker';

import { getFireflyWebOrigin, PROD_API_HOSTNAMES, PROD_SESSION_HOSTNAMES } from '#/constants/fireflyApiUrl.js';
import { bom } from '#/helpers/bom.js';

/**
 * Configures the exception tracker for the campaign site.
 *
 * `enabled` is hostname-based, not build-env-based: every environment embeds
 * the same standalone build, so this project's own `NEXT_PUBLIC_VERCEL_ENV`
 * cannot say where the code is running — inside the iframe the origin is the
 * embedding host (firefly.social vs staging.firefly.social), the same signal
 * `getFireflyApiUrl()` uses.
 */
export function initExceptionTracker(): void {
    configureExceptionTracker({
        enabled: isEnabled(),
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
                environment: resolveEnvironment(hostname),
                vercelEnvironment: envs.external.NEXT_PUBLIC_VERCEL_ENV,
                // Always same-origin: sendBeacon cannot cross origins without CORS
                // the tracker does not give. Embedded on firefly.social the beacon
                // rides the apps/web rewrite onto its own forward route; on the
                // standalone domain it hits this app's route under the basePath.
                beaconUrl: PROD_SESSION_HOSTNAMES.has(hostname)
                    ? '/api/beacon/exceptions'
                    : '/lol-worlds-iframe/api/beacon/exceptions',
                serviceName: 'firefly-lol-worlds-2026',
                getUrls: () => ({
                    // The Firefly web origin matching where this app is running.
                    rootUrl: getFireflyWebOrigin(),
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
}

/** Prod hosts report; anywhere else only with the `?exceptions=1` QA override. */
function isEnabled(): boolean {
    if (typeof window === 'undefined') return false;
    if (PROD_API_HOSTNAMES.has(window.location.hostname)) return true;
    return new URLSearchParams(window.location.search).get('exceptions') === '1';
}

function resolveEnvironment(hostname: string): string {
    if (PROD_API_HOSTNAMES.has(hostname)) return 'production';
    if (hostname === 'staging.firefly.social' || hostname === 'canary.firefly.social') return 'staging';
    return 'development';
}
