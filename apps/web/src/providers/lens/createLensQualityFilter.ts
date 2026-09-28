import type { PostsRequest } from '@lens-protocol/client';

/**
 * Minimum Lens account score for posts shown on public discovery surfaces
 * (discover feed, search). Aligned with the iOS discover feed; it filters
 * out low-quality/spam content from accounts with a low reputation score.
 *
 * Apply it only to surfaces the user did not explicitly navigate to. Profile
 * pages, comments, bookmarks, mentions and the following timeline stay
 * unfiltered, since hiding posts there would look like missing content.
 */
export const LENS_MIN_ACCOUNT_SCORE = 9000;

export function createLensQualityFilter(): Pick<NonNullable<PostsRequest['filter']>, 'accountScore'> {
    return { accountScore: { atLeast: LENS_MIN_ACCOUNT_SCORE } };
}
