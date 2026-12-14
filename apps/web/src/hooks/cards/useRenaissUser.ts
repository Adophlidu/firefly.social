import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { useQuery } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getRenaissUser } from '#/providers/firefly/cards/getRenaissUser.js';

/**
 * The public Renaiss account of any EVM address (Privy, custodial owner or hosted EOA). Disabled for
 * other addresses. `hasAccount` is true only once the account has a hosted EOA, which every Renaiss
 * query (cards, funding) is keyed by. Never requests while the Cards feature flag is off.
 */
export function useRenaissUser(address?: string | null) {
    const enabled = FEATURE_FLAGS.cards && !!address && isValidAddressEthereum(address);

    const query = useQuery({
        queryKey: CARDS_QUERY_KEYS.user(address ?? ''),
        queryFn: () => getRenaissUser(address as string),
        enabled,
        staleTime: STALE_TIMES.MINUTE_5,
    });

    const user = enabled ? (query.data ?? null) : null;
    const accountAddress = user?.depositAddress ?? null;

    return { ...query, user, accountAddress, hasAccount: !!accountAddress };
}
