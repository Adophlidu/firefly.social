import { isRenaissAccountReady, toRenaissAccountOrNull } from '@dimensiondev/renaiss/renaissAccountStage';
import { FireflyApiError } from '@dimensiondev/utils/error';
import { useQuery } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getRenaissAccount } from '#/providers/firefly/cards/getRenaissAccount.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/** Legacy "no account yet" codes (2699: no custodial key, 2704: no account row); `GET account` answers code 0 today. */
const NO_ACCOUNT_CODES = new Set([2699, 2704]);

/**
 * The signed-in Firefly account's Renaiss account. Disabled while signed out. `account` is `null`
 * while it has no hosted EOA yet: `GET account` answers code 0 with `ready: false` and null fields for an
 * account that was never created. `isReady` is the only signal that the account can pull;
 * `accountAddress` is the address every Renaiss query uses.
 */
export function useRenaissAccount() {
    const profileId = useFireflyProfileStore.use.currentProfileSession()?.profileId;
    const isLoggedIn = !!profileId;

    const query = useQuery({
        queryKey: CARDS_QUERY_KEYS.account(profileId),
        queryFn: async ({ signal }) => {
            try {
                return toRenaissAccountOrNull(await getRenaissAccount(signal));
            } catch (error) {
                if (error instanceof FireflyApiError && error.code && NO_ACCOUNT_CODES.has(error.code)) return null;
                throw error;
            }
        },
        enabled: isLoggedIn,
        staleTime: STALE_TIMES.MINUTE_5,
        retry: false,
    });

    const account = isLoggedIn ? (query.data ?? null) : null;

    return {
        ...query,
        account,
        isLoggedIn,
        isReady: isRenaissAccountReady(account),
        accountAddress: account?.depositAddress ?? null,
    };
}
