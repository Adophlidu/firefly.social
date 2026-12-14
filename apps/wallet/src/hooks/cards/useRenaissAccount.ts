import { isRenaissAccountAt, isRenaissAccountReady } from '@dimensiondev/renaiss/renaissAccountStage';
import type { RenaissAccount } from '@dimensiondev/renaiss/types';
import { hasQueryFailed, isQueryFirstAttempt } from '@dimensiondev/utils/queryAttempt';
import { useQuery } from '@tanstack/react-query';

import { isCardsEnabled } from '#/helpers/cards/isCardsEnabled.js';
import { useIsLoginFirefly } from '#/hooks/useIsLogin.js';
import { getRenaissAccountQueryOptions } from '#/queries/renaiss/getRenaissAccountQueryOptions.js';

/**
 * The signed-in user's Renaiss account. Disabled when the Cards flag is off or signed out.
 * `account` is `null` while it has no hosted EOA yet (never created); `canDeposit` is enough to
 * receive a deposit, `isReady` is the only signal that it can pull, and `accountAddress` (the hosted
 * EOA) is the address every other Renaiss query is keyed by. `isLoading` stays true until the
 * query settles, including while a failed first fetch waits for a (paused) retry.
 */
export function useRenaissAccount() {
    const isLogin = useIsLoginFirefly();
    const enabled = isCardsEnabled() && isLogin;
    const query = useQuery({ ...getRenaissAccountQueryOptions(), enabled });

    const account: RenaissAccount | null = enabled ? (query.data ?? null) : null;

    return {
        account,
        accountAddress: account?.depositAddress ?? null,
        canDeposit: isRenaissAccountAt(account, 'deposit'),
        isReady: isRenaissAccountReady(account),
        isLoading: enabled && isQueryFirstAttempt(query),
        isError: enabled && hasQueryFailed(query),
        refetch: query.refetch,
    };
}
