/**
 * PGL CS2 Major Singapore 2026 campaign config (FW-8414).
 *
 * `/v1/activity/info?name=cs2` is the source of truth for status and start/end
 * times; the dates below are fallbacks while it loads or when it fails.
 */

/** Activity `name` slug — resolves the campaign row and scopes every activity call. */
export const CS2_ACTIVITY_NAME = 'cs2';

/** Countdown target while the event has not started yet. */
export const CS2_EVENT_STARTS_AT = '2026-11-24T00:00:00.000Z';

/** Countdown target once the event is live. */
export const CS2_EVENT_ENDS_AT = '2026-12-14T00:00:00.000Z';

/** Fallback activity status until `/v1/activity/info` resolves. */
export const CS2_FALLBACK_ACTIVITY_STATUS: 'not_started' | 'active' | 'ended' = 'not_started';

/** Activity URL used in compose copy and telemetry. */
export const CS2_EVENT_ACTIVITY_URL = 'https://firefly.social/event/cs2';

/** View Games target on web (and in the web embed). */
export const CS2_WEB_CATEGORY_PATH = '/predictions/category/esports/cs2';

/** View Games target in the native app: the esports category. */
export const CS2_NATIVE_CATEGORY_PATH = '/predictions/category/esports';

/** Rows per leaderboard page. */
export const LEADERBOARD_PAGE_SIZE = 10;

/** PnL leaderboard periods (UTC). Period 2 restarts from zero. */
export const PNL_PERIODS = [
    {
        id: 1,
        startsAt: '2026-11-24T00:00:00.000Z',
        endsAt: '2026-12-06T00:00:00.000Z',
        rewards: [260, 180, 130, 100, 80],
    },
    {
        id: 2,
        startsAt: '2026-12-10T00:00:00.000Z',
        endsAt: '2026-12-14T00:00:00.000Z',
        rewards: [280, 190, 140, 105, 85],
    },
] as const;

export type PnlPeriod = (typeof PNL_PERIODS)[number];

/** Period 2 takes over at its start; before that period 1 is shown. */
export function resolvePnlPeriod(now = Date.now()): PnlPeriod {
    return now >= new Date(PNL_PERIODS[1].startsAt).getTime() ? PNL_PERIODS[1] : PNL_PERIODS[0];
}

/** Bracket stages in tab order. */
export const BRACKET_STAGES = ['stage1', 'stage2', 'stage3', 'playoffs'] as const;
export type BracketStageId = (typeof BRACKET_STAGES)[number];

/** Default tab by UTC date: Stage 2 from 11-28, Stage 3 from 12-02, Playoffs from 12-10. */
export function resolveDefaultStage(now = Date.now()): BracketStageId {
    if (now >= Date.parse('2026-12-10T00:00:00.000Z')) return 'playoffs';
    if (now >= Date.parse('2026-12-02T00:00:00.000Z')) return 'stage3';
    if (now >= Date.parse('2026-11-28T00:00:00.000Z')) return 'stage2';
    return 'stage1';
}
