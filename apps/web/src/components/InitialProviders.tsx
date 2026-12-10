'use client';

import { PageRoute, SessionType } from '@dimensiondev/enums';
import { clearChunkReloadGuard, initGlobalErrorHandlers } from '@dimensiondev/exception-tracker';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { SnackbarProvider } from '@dimensiondev/ui/Snackbar';
import { bom } from '@dimensiondev/utils/bom';
import { cn } from '@dimensiondev/utils/cn';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import {
    applyDocumentThemeClass,
    readThemeSources,
    resolveIsDarkMode,
    THEME_COLOR_DARK,
    THEME_COLOR_LIGHT,
} from '@dimensiondev/utils/resolveIsDarkMode';
import { isServer } from '@tanstack/react-query';
import { memo, type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { usePathname } from '#/esm/navigation.js';
import { dismissPermissionMessage } from '#/helpers/enqueuePermissionMessage.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { persistSharerSession } from '#/helpers/sharerSession.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { logger } from '#/libs/Logger.js';
import { configureErrorCapture } from '#/providers/errorCapture/configure.js';
import { trackReferralEvent } from '#/providers/firefly/referral/trackReferral.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { recordUserThemeMode } from '#/services/recordUserThemeMode.js';
import { setupFirebaseFcmConnection } from '#/services/setupFirebaseFcmConnection.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useLeafwatchPersistStore } from '#/store/useLeafwatchPersistStore.js';
import { useThemeModeStore } from '#/store/useThemeModeStore.js';

// Configure exception tracker at module load (runs before any component render)
configureErrorCapture();
initGlobalErrorHandlers();

const PerpsNotifications = dynamic(
    () => import('#/components/Perps/PerpsNotifications.js').then((module) => module.PerpsNotifications),
    { ssr: false },
);

export const InitialProviders = memo(function Providers(props: { children: ReactNode }) {
    const isDarkMode = useIsDarkMode();
    const themeMode = useThemeModeStore.use.themeMode();

    // The app mounted successfully client-side, so any earlier chunk-reload
    // attempt recovered. Clear the guard so a future genuine chunk failure can
    // also recover once. If a reload never recovers, this never runs and the
    // guard stays set — no infinite loop.
    useEffect(() => clearChunkReloadGuard(), []);

    useLayoutEffect(() => {
        // The hook still holds the default `themeMode` on the first client
        // pass. Prefer the persist payload so we never strip `.dark` or rewrite
        // the theme cookie to `light` before the same-origin chat iframe boots.
        const sources = readThemeSources();
        const dark = resolveIsDarkMode(sources.themeMode ?? themeMode, sources.rootClass, sources.isDarkOS);
        applyDocumentThemeClass(dark);
        const meta = document.querySelector('meta[name="theme-color"]');
        meta?.setAttribute('content', dark ? THEME_COLOR_DARK : THEME_COLOR_LIGHT);

        if (!isServer) recordUserThemeMode(dark ? 'dark' : 'light');
    }, [isDarkMode, themeMode]);

    const viewerId = useLeafwatchPersistStore.use.viewerId();
    const setViewerId = useLeafwatchPersistStore.use.setViewerId();

    useEffect(() => {
        if (!viewerId) setViewerId(crypto.randomUUID());

        // Some in-app WebViews expose navigator.serviceWorker without register(); calling it throws synchronously.
        if (typeof navigator.serviceWorker?.register === 'function') {
            navigator.serviceWorker
                .register('/sw.js', { scope: '/' })
                .catch((error) => logger.error('Failed to register service worker', error));
        }
    }, []);

    const handledSharerId = useRef<string | null>(null);
    useEffect(() => {
        const sid = new URLSearchParams(bom.location?.search ?? '').get('sid');
        if (sid) {
            if (handledSharerId.current === sid) return;
            handledSharerId.current = sid;

            const currentUid = getSessionFromStorage(SessionType.Firefly)?.payload?.uid;
            if (currentUid && currentUid === sid) return;

            persistSharerSession(sid);
            void trackReferralEvent(sid).catch((error) =>
                logger.error('Failed to track referral event', { sid, error }),
            );
            void TelemetryProvider.captureEventInSafe(EventId.PAGE_LOAD_SHARE_ID_DETECTED, {});
            return;
        }

        // Fallback: read sharer session from cookies set by middleware for proxy routes
        const cookieSid = document.cookie
            .split('; ')
            .find((row) => row.startsWith('firefly_sharer_sid='))
            ?.split('=')[1];
        if (!cookieSid) return;
        if (handledSharerId.current === cookieSid) return;
        handledSharerId.current = cookieSid;

        const deviceId = document.cookie
            .split('; ')
            .find((row) => row.startsWith('firefly_device_id='))
            ?.split('=')[1];

        persistSharerSession(cookieSid, deviceId);

        document.cookie = 'firefly_sharer_sid=; path=/; max-age=0';
        document.cookie = 'firefly_device_id=; path=/; max-age=0';
    });

    const entryPathname = useRef('');
    const pathname = usePathname();
    useEffect(() => {
        if (!entryPathname.current || pathname === entryPathname.current) {
            entryPathname.current = pathname;
            return;
        }

        useGlobalState.setState((state) => {
            return {
                ...state,
                routeChanged: true,
            };
        });
    }, [pathname]);

    const isLogin = useIsLoginFirefly();
    // Signup creates the session before its profile steps; ask for notifications once the user leaves it.
    const isSignup = isRoutePathname(pathname, PageRoute.Signup);
    useEffect(() => {
        // a prompt queued on the page before /signup would cover its options and take the first Tab stops
        if (isSignup) dismissPermissionMessage();
        else if (isLogin) setupFirebaseFcmConnection();
    }, [isLogin, isSignup]);

    const isMedium = useIsMedium();

    return (
        <SnackbarProvider
            maxSnack={10}
            // Mobile keeps the header (back button, title, tabs) clear: the stack sits at the bottom,
            // above the MobileTabBar (56px plus the home-indicator inset) when the route has one,
            // otherwise above a page's own bottom action bar (useMobileBottomBarInset) or the inset.
            anchorOrigin={
                isMedium ? { vertical: 'top', horizontal: 'right' } : { vertical: 'bottom', horizontal: 'center' }
            }
            containerClassName={
                isMedium
                    ? undefined
                    : 'bottom-[calc(max(env(safe-area-inset-bottom),var(--mobile-bottom-bar-height,0px))+1rem)] [:root:has([data-mobile-tab-bar])_&]:bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)]'
            }
            autoHideDuration={3000}
            classes={{
                variantInfo: cn('!bg-warn'),
            }}
        >
            {isLogin ? <PerpsNotifications /> : null}
            {props.children}
        </SnackbarProvider>
    );
});
