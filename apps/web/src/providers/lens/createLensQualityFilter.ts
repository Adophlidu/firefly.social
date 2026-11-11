import type { LensPostsFilter } from '#/providers/lens/lensPostQueryApi.js';

/**
 * Minimum Lens account score for posts shown on discovery and post search.
 * Aligned with the iOS discover feed; it filters out low-quality/spam content
 * from accounts with a low reputation score (Lens ML Account Score, 1–10000).
 *
 * Profile timelines (posts / media / replies) pass no account score, matching
 * the iOS profile page: scores cluster far below 9000 — an account with years
 * of post history scores 210 — so the threshold blanks real authors' profiles
 * (header loads, timeline stays empty). Comments under a visible post,
 * bookmarks, mentions and the following timeline stay unfiltered too.
 */
export const LENS_MIN_ACCOUNT_SCORE = 9000;

export function createLensQualityFilter(): Pick<LensPostsFilter, 'accountScore'> {
    return { accountScore: { atLeast: LENS_MIN_ACCOUNT_SCORE } };
}
