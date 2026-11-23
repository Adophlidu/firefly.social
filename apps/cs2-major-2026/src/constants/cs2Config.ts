/**
 * PGL CS2 Major Singapore 2026 campaign config (FW-8414).
 *
 * `/v1/cs2-major/state` is the source of truth for the phase, PnL period and
 * end time; nothing here should duplicate them.
 */

/** `activity_name` for the shared Polymarket reward and check-in APIs. */
export const CS2_ACTIVITY_NAME = 'cs2';

/** Activity status until `/v1/cs2-major/state` resolves, or when it fails. */
export const CS2_FALLBACK_ACTIVITY_STATUS = 'not_started';

/** Activity URL used in compose copy and telemetry. */
export const CS2_EVENT_ACTIVITY_URL = 'https://firefly.social/event/cs2';

/** View Games target: the CS2 prediction sub-category. */
export const CS2_CATEGORY_PATH = '/predictions/category/esports/cs2';

/** View Games target in the native app: the esports tab (no sub-category deeplink yet). */
export const CS2_NATIVE_CATEGORY_URL = 'https://firefly.social/polymarket/home?tab=esports';

/** Rows per leaderboard page. */
export const LEADERBOARD_PAGE_SIZE = 10;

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
