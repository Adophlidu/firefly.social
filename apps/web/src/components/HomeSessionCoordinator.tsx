'use client';

import { AsyncStatus } from '@dimensiondev/enums';
import { createContext, memo, type PropsWithChildren, useContext, useEffect, useSyncExternalStore } from 'react';

import { resolveHomeSessionHint, writeHomeSessionHint } from '#/helpers/homeSessionHint.js';
import { useWatchAccountChange } from '#/hooks/useWatchAccountChange.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

const HomeSessionContext = createContext({ isForbiddenError: false });

function subscribeToFireflySession(onStoreChange: () => void) {
    const unsubscribeStore = useFireflyProfileStore.subscribe(onStoreChange);
    const unsubscribeHydration = useFireflyProfileStore.persist.onFinishHydration(() => onStoreChange());
    return () => {
        unsubscribeStore();
        unsubscribeHydration();
    };
}

function getFireflySessionHintSnapshot() {
    const state = useFireflyProfileStore.getState();
    return resolveHomeSessionHint(
        useFireflyProfileStore.persist.hasHydrated() && state.status === AsyncStatus.Idle,
        !!state.currentProfileSession,
    );
}

function useHomeSessionHintSync() {
    const hint = useSyncExternalStore(subscribeToFireflySession, getFireflySessionHintSnapshot, () => undefined);

    useEffect(() => {
        if (!hint) return;
        // Keep the cookie in sync for `/` routing; do not bounce signed-out
        // visitors off /following/posts — that page shows NotLoginFallback.
        writeHomeSessionHint(hint);
    }, [hint]);
}

export const HomeSessionCoordinator = memo(function HomeSessionCoordinator({ children }: PropsWithChildren) {
    const sessionLifecycle = useWatchAccountChange();
    useHomeSessionHintSync();

    return <HomeSessionContext.Provider value={sessionLifecycle}>{children}</HomeSessionContext.Provider>;
});

export function useHomeSessionLifecycle() {
    return useContext(HomeSessionContext);
}
