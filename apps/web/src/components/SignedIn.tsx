'use client';

import type { PropsWithChildren } from 'react';

import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/**
 * Renders children only for a signed-in Firefly user. While the persisted
 * session is still rehydrating we optimistically render children so a
 * logged-in visitor never sees the content flash away.
 */
export function SignedIn({ children }: PropsWithChildren) {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const session = useFireflyProfileStore.use.currentProfileSession();

    if (hydrated && !session) return null;
    return children;
}
