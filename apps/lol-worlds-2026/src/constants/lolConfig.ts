import { envs } from '@dimensiondev/envs/lol-worlds-2026';
/**
 * LoL Worlds 2026 points-contest config.
 *
 * The `/v1/activity/info` endpoint is the source of truth for status, start/end
 * times and the numeric `activity_id`. The date constants below are fallbacks
 * only — used while the info request is loading or has failed so the static
 * preview still renders.
 */

/** Activity `name` slug — resolves the campaign row in `/v1/activity/info`. */
export const LOL_ACTIVITY_NAME = 'lol-worlds';

/** Countdown target while the event has not started yet (counts down to start). */
export const LOL_EVENT_STARTS_AT = '2026-10-20T10:00:00.000Z';

/** Countdown target once the event is live (counts down to end). */
export const LOL_EVENT_ENDS_AT = '2026-11-15T20:00:00.000Z';

/** Fallback activity status until `/v1/activity/info` resolves. */
export const LOL_MOCK_ACTIVITY_STATUS: 'not_started' | 'active' | 'ended' = 'active';

/** Activity URL used in compose copy and telemetry. */
export const LOL_EVENT_ACTIVITY_URL = 'https://firefly.social/event/lol-worlds';

/**
 * Firefly prediction category page for League of Legends (Climb / Keep
 * climbing). The tag scope keeps View All on the Worlds match set — without it
 * the page lists every LoL league and its rows disagree with this campaign.
 */
export const LOL_CATEGORY_PATH = '/predictions/category/esports/lol?tag_slug=lol-worlds-2026';

/** Rows per leaderboard page. */
export const LEADERBOARD_PAGE_SIZE = 10;

/** Mock baseline: participants' starting points (live: the backend's minDepositUsd). */
export const INITIAL_POINTS = 100;

/** Signup deposit bounds — fallbacks while `deposit-rules` has not loaded (match the backend defaults). */
export const SIGNUP_MIN_DEPOSIT = 100;
export const SIGNUP_MAX_DEPOSIT = 1_000_000;
/** Stepper increment fallback; the backend's configured `stepUsd` applies once rules load. */
export const SIGNUP_DEPOSIT_STEP = 100;

/** Quick-pick deposit presets under the signup stepper. */
export const SIGNUP_QUICK_DEPOSITS = [100, 200, 500, 1000];

/**
 * Opt-in mock data for offline development (`NEXT_PUBLIC_POINTS_MOCK=1`):
 * deterministic points/leaderboard/account fixtures instead of the real
 * `/v1/lol-worlds/*` backend. Off by default in every environment.
 */
export const POINTS_MOCK_ENABLED = envs.external.NEXT_PUBLIC_POINTS_MOCK === '1';
