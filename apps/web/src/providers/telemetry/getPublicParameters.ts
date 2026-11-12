import { SessionType, Source } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';

import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { resolvePublicAgent } from '#/helpers/resolvePublicAgent.js';
import { getSharerSessionId } from '#/helpers/sharerSession.js';
import { useDeveloperSettingsState } from '#/store/useDeveloperSettingsStore.js';

export function getPublicParameters(eventId: string, previousEventId: string | null) {
    const fireflySession = getSessionFromStorage(SessionType.Firefly);

    const lensProfile = getCurrentProfileFromStorage(Source.Lens);
    const farcasterProfile = getCurrentProfileFromStorage(Source.Farcaster);
    const xProfile = getCurrentProfileFromStorage(Source.Twitter);
    const bskyProfile = getCurrentProfileFromStorage(Source.Bsky);

    const sid = bom.location ? new URLSearchParams(bom.location.search).get('sid') || getSharerSessionId() : undefined;

    const developmentAPI = useDeveloperSettingsState.getState().developmentAPI;
    const agent = resolvePublicAgent();

    return {
        // ga best practices
        user_id: fireflySession?.profileId, // numeric user id

        public_uuid: eventId,
        public_previous_uuid: previousEventId,

        public_ua: bom.navigator?.userAgent,
        public_href: bom.location?.href,

        // native WebView vs browser — mirrors AgentProvider / ?agent=
        agent,
        public_agent: agent,

        // firefly session
        public_account_id: fireflySession?.accountIdForEvent,
        public_use_development_api: developmentAPI,

        // vercel region
        public_ip_timezone: bom.window?.VERCEL_IP_TIMEZONE,
        public_ip_city: bom.window?.VERCEL_IP_CITY,
        public_ip_country: bom.window?.VERCEL_IP_COUNTRY,
        public_ip_region: bom.window?.VERCEL_IP_REGION,

        // sharer firefly uid
        public_s: sid,
        public_sid: sid,

        // firefly account id
        firefly_account_id: fireflySession?.accountIdForEvent,

        // social login parameters
        twitter_username: xProfile?.handle,
        lens_handle: lensProfile?.handle,
        farcaster_id: farcasterProfile?.profileId,
        bsky_id: bskyProfile?.profileId,

        activity:
            bom.location?.pathname?.startsWith('/events') || bom.location?.pathname?.startsWith('/event/')
                ? bom.location.href
                : undefined,
    };
}
