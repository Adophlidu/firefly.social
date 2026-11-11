import { EMPTY_LIST } from '@dimensiondev/constants';
import { SessionType } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';

import { LENS_SUGGESTED_FOLLOWS_SEED } from '#/constants/lens.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { FollowersOrderBy, PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensAccountRecommendations, fetchLensFollowers } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

// Lens cursors are signed per resolver: a cursor issued by the followers fallback is
// rejected by `fetchAccountRecommendations` (and vice versa) with "Invalid cursor".
// Prefixing the indicator id marks a cursor as issued by the recommendations
// resolver, so pagination stays on the resolver that produced it.
const RECOMMENDATIONS_CURSOR_PREFIX = 'lens-recs:';

export async function getLensSuggestedFollows(indicator?: PageIndicator): Promise<Pageable<Profile>> {
    const session = getSessionFromStorage(SessionType.Lens);

    const cursor = ensureCursor(indicator);
    const recommendationsCursor = cursor?.startsWith(RECOMMENDATIONS_CURSOR_PREFIX)
        ? cursor.slice(RECOMMENDATIONS_CURSOR_PREFIX.length)
        : undefined;
    const fromRecommendations = recommendationsCursor !== undefined;

    // The personalized recommendations backend is unreliable (it returns RPC NotFound
    // while Lens' ML project is gone); degrade to the fallback list signed-out users
    // get instead of failing the whole page.
    const recommended =
        session && (!cursor || fromRecommendations)
            ? await runInSafeAsync(
                  () =>
                      fetchLensAccountRecommendations({
                          // `lens-recs:` alone would strip to an empty string — send no cursor instead.
                          cursor: recommendationsCursor || undefined,
                          pageSize: PageSize.Fifty,
                          account: safeEvmAddress(session.profileId),
                      }),
                  {
                      onError: (error) => {
                          // Lens' ML backend is gone upstream: every recommendations call fails with
                          // RPC NotFound and the seed-followers fallback below handles it (FW-8101).
                          // Reporting each occurrence is noise, not signal.
                          if (error instanceof Error && error.message.includes('RPC error: status: NotFound')) return;
                          captureException(ExceptionId.RUNTIME_ERROR, error, {
                              handler: 'getLensSuggestedFollows',
                              op: 'fetchAccountRecommendations',
                          });
                      },
                  },
              )
            : null;

    // A recommendations chain that broke mid-way cannot continue on the followers fallback
    // (its cursor is signed for the recommendations resolver) — end the list
    // instead of throwing or mixing cursors.
    if (fromRecommendations && !recommended) {
        return createPageable(EMPTY_LIST, createIndicator(indicator), undefined);
    }

    // 2026-11: the API rejects unbounded ACCOUNT_SCORE ordering on `accounts` (it caused
    // Aurora outages upstream), so the old global top-accounts fallback is gone. The
    // score-ordered followers of the official Lens account stand in: bounded by that
    // follow graph the ordering stays legal, and its top names are the community core.
    // Unwrap `{ follower }` so the recommendations and fallback shapes stay interchangeable.
    const result =
        recommended ??
        (await fetchLensFollowers({
            account: LENS_SUGGESTED_FOLLOWS_SEED,
            cursor,
            pageSize: PageSize.Fifty,
            orderBy: FollowersOrderBy.AccountScore,
        }).then(({ items, pageInfo }) => ({ items: items.map(({ follower }) => follower), pageInfo })));

    return createPageable(
        result?.items.map(formatLensProfileV3) || EMPTY_LIST,
        createIndicator(indicator),
        result?.pageInfo.next
            ? createNextIndicator(indicator, (recommended ? RECOMMENDATIONS_CURSOR_PREFIX : '') + result.pageInfo.next)
            : undefined,
    );
}
