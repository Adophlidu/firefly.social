import { useQuery } from '@tanstack/react-query';

import { getPolymarketAccount } from '#/providers/firefly/prediction/getPolymarketAccount.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/** The signed-in user's Polymarket account; null when they have none, undefined while signed out or loading. */
export function usePolymarketAccount() {
    const profileId = useFireflyProfileStore.use.currentProfileSession()?.profileId;

    return useQuery({
        queryKey: ['getPolymarketAccount', profileId],
        queryFn: () => getPolymarketAccount(),
        enabled: !!profileId,
        retry: false,
        retryOnMount: false,
    });
}
