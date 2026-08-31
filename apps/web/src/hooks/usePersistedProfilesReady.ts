'use client';

import { AsyncStatus } from '@dimensiondev/enums';

import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useBskyProfileStore } from '#/store/useProfileStore/useBskyProfileStore.js';
import { useFarcasterProfileStore } from '#/store/useProfileStore/useFarcasterProfileStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';
import { useTwitterProfileStore } from '#/store/useProfileStore/useTwitterProfileStore.js';

function isStoreReady(hydrated: boolean, status: AsyncStatus) {
    return hydrated && status !== AsyncStatus.Pending;
}

/**
 * True once every persisted profile store has rehydrated and left its init
 * `Pending` phase. `currentProfile` is hidden while status is Pending, so
 * login checks must wait for this before treating an empty profile as signed-out.
 */
export function usePersistedProfilesReady() {
    const fireflyHydrated = usePersistHydrated(useFireflyProfileStore);
    const farcasterHydrated = usePersistHydrated(useFarcasterProfileStore);
    const lensHydrated = usePersistHydrated(useLensProfileStore);
    const twitterHydrated = usePersistHydrated(useTwitterProfileStore);
    const bskyHydrated = usePersistHydrated(useBskyProfileStore);

    const fireflyStatus = useFireflyProfileStore.use.status();
    const farcasterStatus = useFarcasterProfileStore.use.status();
    const lensStatus = useLensProfileStore.use.status();
    const twitterStatus = useTwitterProfileStore.use.status();
    const bskyStatus = useBskyProfileStore.use.status();

    return (
        isStoreReady(fireflyHydrated, fireflyStatus) &&
        isStoreReady(farcasterHydrated, farcasterStatus) &&
        isStoreReady(lensHydrated, lensStatus) &&
        isStoreReady(twitterHydrated, twitterStatus) &&
        isStoreReady(bskyHydrated, bskyStatus)
    );
}
