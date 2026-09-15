'use client';

import { AsyncStatus } from '@dimensiondev/enums';
import type { PropsWithChildren } from 'react';

import { FollowingFeedSkeleton } from '#/components/FollowingFeedSkeleton.js';
import { HomeSessionRecovery } from '#/components/HomeSessionRecovery.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useBskyProfileStore } from '#/store/useProfileStore/useBskyProfileStore.js';
import { useFarcasterProfileStore } from '#/store/useProfileStore/useFarcasterProfileStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';
import { useTwitterProfileStore } from '#/store/useProfileStore/useTwitterProfileStore.js';

/** Waits for session restore; signed-out visitors get NotLoginFallback via HomeSessionRecovery. */
export function HomeAccessReadyBoundary({ children }: PropsWithChildren) {
    const fireflyHydrated = usePersistHydrated(useFireflyProfileStore);
    const fireflyStatus = useFireflyProfileStore.use.status();
    const fireflySession = useFireflyProfileStore.use.currentProfileSession();

    const farcasterHydrated = usePersistHydrated(useFarcasterProfileStore);
    const lensHydrated = usePersistHydrated(useLensProfileStore);
    const bskyHydrated = usePersistHydrated(useBskyProfileStore);
    const twitterHydrated = usePersistHydrated(useTwitterProfileStore);

    const farcasterSession = useFarcasterProfileStore.use.currentProfileSession();
    const lensSession = useLensProfileStore.use.currentProfileSession();
    const bskySession = useBskyProfileStore.use.currentProfileSession();
    const twitterSession = useTwitterProfileStore.use.currentProfileSession();

    if (!fireflyHydrated || fireflyStatus !== AsyncStatus.Idle) return <FollowingFeedSkeleton />;

    // Firefly is the usual gate, but an X-only (or other social-only) visitor must
    // not be told to Sign In when a social session is already restored — e.g. X
    // stays whitelist-gated out of the Following feed while Twitter persist remains.
    if (fireflySession) return children;

    const socialHydrated = farcasterHydrated && lensHydrated && bskyHydrated && twitterHydrated;
    if (!socialHydrated) return <FollowingFeedSkeleton />;

    const socialSignedIn = !!(farcasterSession || lensSession || bskySession || twitterSession);
    if (socialSignedIn) return children;

    return <HomeSessionRecovery />;
}
