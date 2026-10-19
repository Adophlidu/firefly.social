import { VERCEL_ENV } from '@dimensiondev/enums';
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
export const LOL_ACTIVITY_NAME = 'lol-worlds-2026';

/** Countdown target while the event has not started yet (counts down to start). */
export const LOL_EVENT_STARTS_AT = '2026-10-20T10:00:00.000Z';

/** Countdown target once the event is live (counts down to end). */
export const LOL_EVENT_ENDS_AT = '2026-11-15T20:00:00.000Z';

/** Fallback activity status until `/v1/activity/info` resolves. */
export const LOL_MOCK_ACTIVITY_STATUS: 'not_started' | 'active' | 'ended' = 'active';

/** Activity + share URL used in compose copy and telemetry. */
export const LOL_EVENT_SHARE_URL = 'https://firefly.social/event/lol-worlds';
export const LOL_EVENT_ACTIVITY_URL = 'https://firefly.social/event/lol-worlds';

/** Firefly prediction category page for League of Legends (Climb / Keep climbing). */
export const LOL_CATEGORY_PATH = '/prediction/category/esports/league-of-legends';

/** Rows per leaderboard page. */
export const LEADERBOARD_PAGE_SIZE = 10;

/** Every participant starts with this many contest points. */
export const INITIAL_POINTS = 100;

/** Signup deposit stepper — min, step and wallet-balance floor (USDC). */
export const SIGNUP_MIN_DEPOSIT = 100;
export const SIGNUP_DEPOSIT_STEP = 100;
/** Signup requires at least this much USDC cash in the Predict wallet. */
export const SIGNUP_MIN_WALLET_CASH = 100;

/**
 * Points-contest backend (FW-8288). The typed client targets the
 * `/v1/polymarket/activity/points/*` family; until the backend ships, mock
 * data is served when this flag is on. Default: on in every non-production
 * environment so the page renders out of the box.
 */
export const POINTS_MOCK_ENABLED =
    envs.external.NEXT_PUBLIC_POINTS_MOCK === '1' ||
    (envs.external.NEXT_PUBLIC_POINTS_MOCK === '' && envs.external.NEXT_PUBLIC_VERCEL_ENV !== VERCEL_ENV.Production);
