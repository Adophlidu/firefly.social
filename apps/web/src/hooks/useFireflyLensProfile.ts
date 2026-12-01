import { AsyncStatus } from '@dimensiondev/enums';
import { useQuery } from '@tanstack/react-query';

import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { ensureFireflyLensSessionInStore } from '#/services/ensureFireflyLensSessionInStore.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/**
 * The Firefly Lens account of the signed-in user, or null. The store is filled
 * only on page load, so a login later in the tab loads it here once per uid.
 */
export function useFireflyLensProfile() {
    const isLogin = useIsLoginFirefly();
    const uid = useFireflyProfileStore.use.currentProfile()?.profileId;
    const profile = useFireflyLensProfileStore.use.currentProfile();
    const status = useFireflyLensProfileStore.use.status();

    useQuery({
        queryKey: ['firefly-lens-profile', uid],
        enabled: isLogin && !!uid && !profile && status === AsyncStatus.Idle,
        // The endpoint logs in to Lens server-side on every call (ADR 0003), so never refetch.
        staleTime: Infinity,
        retry: false,
        queryFn: async () => {
            await ensureFireflyLensSessionInStore(
                useFireflyLensProfileStore.getState(),
                // Drop the result if the user signed out or switched accounts meanwhile.
                () => useFireflyProfileStore.getState().currentProfile?.profileId === uid,
            );
            return null;
        },
    });

    return isLogin ? profile : null;
}
