import type { CampaignApp } from '@dimensiondev/campaign/app/createCampaignApp';
import { CampaignTelemetry, createTelemetryAccountId } from '@dimensiondev/campaign/observability/telemetry';
import { envs } from '@dimensiondev/envs/campaigns';

// After changing this enum, run `pnpm --filter @dimensiondev/telemetry-dictionary extract`.
export enum EventId {
    EVENT_JOIN_CLICK = 'event_join_click',
    EVENT_SHARE_CLICK = 'event_share_click',
    EVENT_REDIRECT_CLICK = 'event_redirect_click',
    POLYMARKET_EVENT_OPEN_SUCCESS = 'polymarket_event_open_success',
}

interface ActivityParameters {
    /** The campaign's public URL, which tells campaigns apart in GA. */
    activity: string;
    firefly_account_id?: string;
}

interface Events {
    [EventId.EVENT_JOIN_CLICK]: { parameters: ActivityParameters };
    [EventId.EVENT_SHARE_CLICK]: { parameters: ActivityParameters };
    [EventId.EVENT_REDIRECT_CLICK]: { parameters: ActivityParameters };
    [EventId.POLYMARKET_EVENT_OPEN_SUCCESS]: {
        parameters: { event_slug: string; source: 'exclusive event'; firefly_account_id?: string };
    };
}

const telemetry = new CampaignTelemetry<Events>(
    envs.external.NEXT_PUBLIC_TELEMETRY !== 'disabled',
    process.env.NODE_ENV !== 'production',
);

/** The GA events every campaign reports, bound to one campaign. */
export function createCampaignEvents(campaign: CampaignApp, slug: string) {
    const activity = `https://firefly.social/event/${slug}`;
    const accountId = createTelemetryAccountId(campaign.fetchFireflyAccountId);

    async function captureActivityEvent(
        id: EventId.EVENT_JOIN_CLICK | EventId.EVENT_SHARE_CLICK | EventId.EVENT_REDIRECT_CLICK,
    ) {
        return telemetry.captureEventInSafe(id, { activity, ...(await accountId.withAccountId()) });
    }

    return {
        /** Pass to `useAccountQuerySync`, so events after a login change carry the new account. */
        resetAccountId: accountId.reset,
        captureJoinClick: () => captureActivityEvent(EventId.EVENT_JOIN_CLICK),
        captureShareClick: () => captureActivityEvent(EventId.EVENT_SHARE_CLICK),
        captureRedirectClick: () => captureActivityEvent(EventId.EVENT_REDIRECT_CLICK),
        async capturePolymarketEventOpen(eventSlug: string) {
            return telemetry.captureEventInSafe(EventId.POLYMARKET_EVENT_OPEN_SUCCESS, {
                event_slug: eventSlug,
                source: 'exclusive event',
                ...(await accountId.withAccountId()),
            });
        },
    };
}
