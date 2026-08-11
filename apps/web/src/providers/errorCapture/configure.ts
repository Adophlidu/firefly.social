import { IS_PRODUCTION } from '@dimensiondev/constants';
import { EXCEPTION_TRACKER_URL } from '@dimensiondev/constants/static';
import { SessionType, Source } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { configureExceptionTracker } from '@dimensiondev/exception-tracker';
import { bom } from '@dimensiondev/utils/bom';

import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { getTraceContext } from '#/providers/errorCapture/getTraceContext.js';
import { settings } from '#/settings/index.js';

/**
 * Configures the exception tracker with app-specific settings.
 * Call this once at app startup (client and server).
 */
export function configureErrorCapture(): void {
    configureExceptionTracker({
        enabled: IS_PRODUCTION,
        reportResourceLoadErrors: false,
        // Static <script>/<link> chunk failures (post-deploy skew / aborted nav
        // fetches) surface as capture-phase `error` events, which
        // reportResourceLoadErrors:false leaves silent. Report *only* Next
        // chunk/css assets as CHUNK_LOAD_ERROR (+ one-shot reload) and keep the
        // rest (IMG/etc.) silent.
        reportChunkResourceErrors: true,
        // Correlate each report with its active OTel span (sync — sendBeacon can't await).
        getTraceContext,
        // Breadcrumbs: record what the user did immediately before an error.
        breadcrumbs: {
            enabled: true,
            max: 50,
            autoNavigation: true,
            autoFetch: true,
            autoXhr: true,
            autoConsole: true,
            autoClick: false,
        },
        getClient: () => ({
            version: envs.shared.VERSION,
            commitHash: envs.shared.COMMIT_HASH,
            environment: IS_PRODUCTION ? 'production' : 'development',
            vercelEnvironment: envs.external.NEXT_PUBLIC_VERCEL_ENV,
            beaconUrl: '/api/beacon/exceptions',
            serviceName: 'firefly-web',
            getBom: () => ({
                navigator: bom.navigator,
                location: bom.location,
                window: bom.window as Window & Record<string, unknown>,
            }),
            getUrls: () => ({
                rootUrl: settings.FIREFLY_ROOT_URL,
                siteUrl: envs.external.NEXT_PUBLIC_SITE_URL,
                frameServerUrl: settings.FRAME_SERVER_URL,
            }),
        }),
        getServer: () => ({
            baseUrl: EXCEPTION_TRACKER_URL,
            version: envs.shared.VERSION,
            commitHash: envs.shared.COMMIT_HASH,
            environment: IS_PRODUCTION ? 'production' : 'development',
            vercelEnvironment: envs.external.NEXT_PUBLIC_VERCEL_ENV,
            serviceName: 'firefly-server',
        }),
        getUserContext: () => {
            const fireflySession = getSessionFromStorage(SessionType.Firefly);
            const twitterProfile = getCurrentProfileFromStorage(Source.Twitter);
            const lensProfile = getCurrentProfileFromStorage(Source.Lens);
            const farcasterProfile = getCurrentProfileFromStorage(Source.Farcaster);
            const bskyProfile = getCurrentProfileFromStorage(Source.Bsky);

            return {
                user_id: fireflySession?.profileId,
                twitter_username: twitterProfile?.handle,
                lens_handle: lensProfile?.handle,
                farcaster_id: farcasterProfile?.profileId,
                bsky_id: bskyProfile?.profileId,
            };
        },
    });
}
