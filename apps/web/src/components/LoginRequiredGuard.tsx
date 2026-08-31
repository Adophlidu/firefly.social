'use client';

import type { LoginFallbackSource } from '@dimensiondev/enums';
import type { HTMLProps, PropsWithChildren, ReactNode } from 'react';

import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { usePersistedProfilesReady } from '#/hooks/usePersistedProfilesReady.js';

interface Props extends HTMLProps<HTMLDivElement> {
    source: LoginFallbackSource;
    fallback?: ReactNode;
    required?: boolean;
}

export function LoginRequiredGuard({
    source,
    children,
    fallback,
    className,
    required = true,
}: PropsWithChildren<Props>) {
    const isLogin = useIsLogin(isSocialSource(source) ? source : undefined);
    const profilesReady = usePersistedProfilesReady();

    if (!required) return children;

    // Persist stores start empty and hide `currentProfile` while status is
    // Pending. Keep rendering children until restore finishes so a logged-in
    // visitor never sees the login fallback flash on refresh.
    if (!profilesReady) return children;

    if (!isLogin) {
        if (fallback) return fallback;
        return <NotLoginFallback source={source} className={className} />;
    }

    return children;
}
