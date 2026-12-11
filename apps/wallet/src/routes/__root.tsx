import '#/globals.css';
import '@dimensiondev/ui/Tooltip.css';

import { STATUS } from '@dimensiondev/enums';
import { APP_BASE_PATH, envs } from '@dimensiondev/envs/wallet';
import { SnackbarProvider } from '@dimensiondev/ui/Snackbar';
import { cn } from '@dimensiondev/utils/cn';
import { FESTIVE_SKIN_INIT_SCRIPT } from '@dimensiondev/utils/festiveSkin';
import { installFireflyDevKeyFetch } from '@dimensiondev/utils/fireflyDevKey';
import { THEME_INIT_SCRIPT } from '@dimensiondev/utils/resolveIsDarkMode';
import {
    createRootRoute,
    HeadContent,
    Outlet,
    ScriptOnce,
    Scripts,
    useLocation,
    useRouterState,
} from '@tanstack/react-router';
import { Analytics } from '@vercel/analytics/react';
import { NuqsAdapter } from 'nuqs/adapters/react';
import type { ReactNode } from 'react';
import { z } from 'zod/v3';

import { ClientProviders } from '#/components/ClientProviders.js';
import { ErrorBoundary } from '#/components/ErrorBoundary.js';
import { FestiveSkinSync } from '#/components/FestiveSkinSync.js';
import { GlobalError } from '#/components/GlobalError.js';
import { LinguiClientProvider } from '#/components/LinguiClientProvider.js';
import { LoginRequired } from '#/components/LoginRequired.js';
import { ModalRouteLayer } from '#/components/ModalRouteLayer.js';
import { PerpsProvider } from '#/components/Perps/PerpsProvider.js';
import { PrivyReadyRequired } from '#/components/PrivyReadyRequired.js';
import { RouteChangedHandler } from '#/components/RouteChangedHandler.js';
import { SnackbarBridge } from '#/components/SnackbarBridge.js';
import { ModalType } from '#/configs/modalRoutes.js';
import { getLocalFromClientCookies } from '#/helpers/getCookies.js';
import { useHideW3mModalScrollbars } from '#/hooks/useHideW3mModalScrollbars.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { Modals } from '#/modals/index.js';

// At module scope, before any route queries: Firefly API requests carry the test-backend key
// entered on the apps/web gate. TanStack Start uses its built-in client entry (there is no
// src/client.tsx; src/entry-client.tsx is not loaded), so this is the earliest app module. No-op on the server.
if (envs.external.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE === STATUS.Enabled) installFireflyDevKeyFetch();

const rootSearchSchema = z.object({
    modal: z.nativeEnum(ModalType).optional(),
});

export const Route = createRootRoute({
    validateSearch: rootSearchSchema,
    // `serverContext.locale` comes from the request middleware in src/start.ts during SSR.
    // It is undefined on the client (revalidation), which falls back to the exact same
    // resolution the hydration render uses, so the two never disagree.
    loader: ({ serverContext }) => ({ locale: serverContext?.locale ?? getLocalFromClientCookies() }),
    head: () => ({
        meta: [
            { charSet: 'utf-8' },
            { name: 'viewport', content: 'width=device-width, initial-scale=1' },
            { title: 'Firefly Wallet' },
            { name: 'description', content: 'A modern wallet application' },
        ],
        links: [{ rel: 'icon', href: '/favicon.ico' }],
    }),
    component: RootLayout,
});

function RootLayout() {
    return (
        <RootDocument>
            <Outlet />
            <ModalRouteLayer />
        </RootDocument>
    );
}

function RootDocument({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    const route = `${APP_BASE_PATH}${pathname}`;
    const { locale } = Route.useLoaderData();
    const isPerpsRoute = useRouterState({
        select: (state) => state.matches.some((match) => match.routeId === '/perps'),
    });
    const isDarkMode = useIsDarkMode();
    // The w3m modal's shadow roots are unreachable from page CSS; hide its
    // scrollbars (including transient ones while it opens) from inside.
    useHideW3mModalScrollbars();

    return (
        <html
            lang="en"
            className={cn(
                // no-scrollbar: the w3m modal toggles body overflow on open/close;
                // a visible document scrollbar would then flash and shift the layout
                // width, so hide it app-wide like the native apps.
                'no-scrollbar overscroll-contain',
                isDarkMode ? 'dark' : 'light',
                {
                    'h-full overflow-hidden': isPerpsRoute,
                },
            )}
            suppressHydrationWarning
        >
            <head>
                <HeadContent />
                <ScriptOnce>{THEME_INIT_SCRIPT}</ScriptOnce>
                {/* Pre-paint: the Christmas skin's <html data-skin="xmas">, decided like apps/web from
                    the preference apps/web keeps in the shared localStorage,
                    so the embedded wallet's first paint already matches the page around it. */}
                <ScriptOnce>{FESTIVE_SKIN_INIT_SCRIPT}</ScriptOnce>
            </head>
            <body
                // Unified page background across the wallet (bg-pageBg; light is Figma #F6F8FA, dark the same as apps/web).
                className={cn('mx-auto flex min-h-screen flex-col items-center bg-pageBg text-main', {
                    'h-full min-h-0 overflow-hidden': isPerpsRoute,
                })}
            >
                <div
                    className={cn('flex w-full max-w-[800px] flex-1 flex-col items-center', {
                        'min-h-0 overflow-hidden': isPerpsRoute,
                    })}
                >
                    <LinguiClientProvider locale={locale}>
                        <ClientProviders>
                            <NuqsAdapter>
                                <LoginRequired>
                                    <PrivyReadyRequired>
                                        <SnackbarProvider
                                            maxSnack={3}
                                            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                                            autoHideDuration={4000}
                                            classes={{}}
                                            // Span the iframe width at the top, and stay above the
                                            // portalled Radix dialogs / vaul drawers (both z-50).
                                            // The container itself must not swallow clicks.
                                            containerClassName="pointer-events-none inset-x-4 !z-toast [&>*]:pointer-events-auto"
                                        >
                                            <SnackbarBridge />
                                            <RouteChangedHandler />
                                            <ErrorBoundary fallback={GlobalError}>
                                                <PerpsProvider>
                                                    {children}
                                                    <Modals />
                                                </PerpsProvider>
                                            </ErrorBoundary>
                                        </SnackbarProvider>
                                    </PrivyReadyRequired>
                                </LoginRequired>
                            </NuqsAdapter>
                        </ClientProviders>
                    </LinguiClientProvider>
                </div>
                {/* Outside the login / Privy gates, so the skin follows the parent page even while
                    those render a placeholder. */}
                <FestiveSkinSync />
                <Analytics route={route} path={route} />
                <Scripts />
            </body>
        </html>
    );
}
