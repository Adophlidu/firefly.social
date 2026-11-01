import type { LensPostsFilter } from '#/providers/lens/lensPostQueryApi.js';

/**
 * Minimum Lens account score for posts shown on discovery and profile feeds.
 * Aligned with the iOS discover feed; it filters out low-quality/spam content
 * from accounts with a low reputation score (Lens ML Account Score, 1–10000).
 *
 * Used on discover, post search, and Lens profile timelines (posts / media /
 * replies): the profile header still loads, but the timeline is empty below
 * this threshold. Comments under a visible post, bookmarks, mentions and the
 * following timeline stay unfiltered so intentional navigation is not blanked.
 */
export const LENS_MIN_ACCOUNT_SCORE = 9000;

export function createLensQualityFilter(): Pick<LensPostsFilter, 'accountScore'> {
    return { accountScore: { atLeast: LENS_MIN_ACCOUNT_SCORE } };
}
