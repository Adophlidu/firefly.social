'use client';

import { useRouter } from '@bprogress/next';
import { PageRoute } from '@dimensiondev/enums';
import { useCallback } from 'react';

import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

export function useComeBack(path?: PageRoute) {
    const router = useRouter();
    const isLogin = useIsLogin();

    const defaultPath = path || (isLogin ? PageRoute.FollowingPosts : PageRoute.DiscoverPosts);

    return useCallback(() => {
        const routeChanged = useGlobalState.getState().routeChanged;
        // routeChanged lives in sessionStorage for the whole tab, so it can be set while this page is
        // the first history entry (open it directly, visit another page, come back with the browser's
        // back button). router.back() would then do nothing.
        const canGoBack = 'navigation' in window ? window.navigation.canGoBack : true;
        if (!routeChanged || !canGoBack) {
            router.push(defaultPath);
            return;
        }

        router.back();
    }, [defaultPath, router]);
}
