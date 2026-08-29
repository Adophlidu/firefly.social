'use client';

import { AsyncStatus, PageRoute } from '@dimensiondev/enums';
import { hasLocalePrefix, stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
// eslint-disable-next-line no-restricted-imports -- this coordinator renders above ProgressProvider (see layout-body.tsx), so @bprogress/next's useRouter would throw "useProgress must be used within a ProgressProvider"
import { usePathname, useRouter } from 'next/navigation.js';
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
    const pathname = usePathname();
    // The root coordinator is mounted above ProgressProvider, so the progress-aware router is unavailable here.
    const router = useRouter();

    useEffect(() => {
        if (!hint) return;
        writeHomeSessionHint(hint);

        const route = stripLocalePathname(pathname);
        // The public Discover feed (/posts) stays browsable while signed out;
        // only the personalized Following feed redirects to signup.
        if (hint !== '0' || route !== PageRoute.FollowingPosts) return;

        const localePrefix = hasLocalePrefix(pathname) ? `/${pathname.split('/')[1]}` : '';
        router.replace(`${localePrefix}${PageRoute.Signup}`);
    }, [hint, pathname, router]);
}

export const HomeSessionCoordinator = memo(function HomeSessionCoordinator({ children }: PropsWithChildren) {
    const sessionLifecycle = useWatchAccountChange();
    useHomeSessionHintSync();

    return <HomeSessionContext.Provider value={sessionLifecycle}>{children}</HomeSessionContext.Provider>;
});

export function useHomeSessionLifecycle() {
    return useContext(HomeSessionContext);
}
