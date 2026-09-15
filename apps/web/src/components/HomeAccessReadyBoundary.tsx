'use client';

import { AsyncStatus } from '@dimensiondev/enums';
import type { PropsWithChildren } from 'react';

import { FollowingFeedSkeleton } from '#/components/FollowingFeedSkeleton.js';
import { HomeSessionRecovery } from '#/components/HomeSessionRecovery.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/** Waits for Firefly restore; signed-out visitors get NotLoginFallback via HomeSessionRecovery. */
export function HomeAccessReadyBoundary({ children }: PropsWithChildren) {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const status = useFireflyProfileStore.use.status();
    const session = useFireflyProfileStore.use.currentProfileSession();

    if (!hydrated || status !== AsyncStatus.Idle) return <FollowingFeedSkeleton />;
    if (!session) return <HomeSessionRecovery />;
    return children;
}
