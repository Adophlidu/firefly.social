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
import { AccountsOrderBy, PageSize } from '@lens-protocol/client';
import { fetchAccountRecommendations, fetchAccounts } from '@lens-protocol/client/actions';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { ensureLensResult } from '#/providers/lens/ensureLensResult.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { getLensClient } from '#/providers/lens/getLensClient.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function getLensSuggestedFollows(indicator?: PageIndicator): Promise<Pageable<Profile>> {
    const session = getSessionFromStorage(SessionType.Lens);

    // The personalized recommendations backend is unreliable (it returns RPC NotFound
    // while Lens' Spanner instance is down); degrade to the account-score list signed-out
    // users get instead of failing the whole page.
    const recommended = session
        ? await runInSafeAsync(
              () =>
                  ensureLensResult(
                      fetchAccountRecommendations(getLensClient(), {
                          cursor: ensureCursor(indicator),
                          pageSize: PageSize.Fifty,
                          account: safeEvmAddress(session.profileId),
                      }),
                  ),
              {
                  onError: (error) =>
                      captureException(ExceptionId.RUNTIME_ERROR, error, {
                          handler: 'getLensSuggestedFollows',
                          op: 'fetchAccountRecommendations',
                      }),
              },
          )
        : null;

    const result =
        recommended ??
        (await ensureLensResult(
            fetchAccounts(getLensClient(), {
                cursor: ensureCursor(indicator),
                pageSize: PageSize.Fifty,
                orderBy: AccountsOrderBy.AccountScore,
            }),
        ));

    return createPageable(
        result?.items.map(formatLensProfileV3) || EMPTY_LIST,
        createIndicator(indicator),
        result?.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
