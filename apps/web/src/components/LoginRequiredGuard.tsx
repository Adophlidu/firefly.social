'use client';

import type { LoginFallbackSource } from '@dimensiondev/enums';
import { type HTMLProps, type PropsWithChildren, type ReactNode, useEffect } from 'react';

import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { useBskyProfileStore } from '#/store/useProfileStore/useBskyProfileStore.js';
import { useFarcasterProfileStore } from '#/store/useProfileStore/useFarcasterProfileStore.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';
import { useTwitterProfileStore } from '#/store/useProfileStore/useTwitterProfileStore.js';

interface Props extends HTMLProps<HTMLDivElement> {
    source: LoginFallbackSource;
    fallback?: ReactNode;
    required?: boolean;
    // When signed out, also pop the login modal on top of rendering the fallback.
    autoPrompt?: boolean;
}

export function LoginRequiredGuard({
    source,
    children,
    fallback,
    className,
    required = true,
    autoPrompt = false,
}: PropsWithChildren<Props>) {
    const isLogin = useIsLogin(isSocialSource(source) ? source : undefined);

    // Persist stores are empty on first client render; wait for rehydration so a
    // logged-in visitor never sees the modal flash open.
    const lensHydrated = usePersistHydrated(useLensProfileStore);
    const farcasterHydrated = usePersistHydrated(useFarcasterProfileStore);
    const twitterHydrated = usePersistHydrated(useTwitterProfileStore);
    const bskyHydrated = usePersistHydrated(useBskyProfileStore);
    const hydrated = lensHydrated && farcasterHydrated && twitterHydrated && bskyHydrated;

    const shouldPrompt = autoPrompt && required && !isLogin && hydrated;
    useEffect(() => {
        if (shouldPrompt) openLoginModalWithGuard();
    }, [shouldPrompt]);

    if (!required) return children;

    if (!isLogin) {
        if (fallback) return fallback;
        return <NotLoginFallback source={source} className={className} />;
    }

    return children;
}
