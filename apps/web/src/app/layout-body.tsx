'use client';

import type { ReactNode } from 'react';

import { AppServices, AppWalletService } from '#/components/AppServices.js';
import { DirectMessagePanelHost } from '#/components/DirectMessagePanelHost.js';
import { SilentErrorBoundary } from '#/components/ErrorBoundary/index.js';
import { HomeSessionCoordinator } from '#/components/HomeSessionCoordinator.js';
import { Providers } from '#/components/Providers.js';
import { RouteProgressBar } from '#/components/RouteProgressBar.js';
import { SessionUnauthorizedBoundaryTrigger } from '#/components/SessionUnauthorizedBoundaryTrigger.js';
import { dynamic } from '#/esm/dynamic.js';

const Modals = dynamic(() => import('#/modals/index.js').then((m) => m.Modals), { ssr: false });

const BeforeUnload = dynamic(() => import('#/components/Compose/BeforeUnload.js').then((m) => m.BeforeUnload), {
    ssr: false,
});

interface LayoutBodyProps {
    locale?: string;
    children: ReactNode;
}

/**
 * Route-agnostic providers, overlays and the browser-only singletons
 * (`AppServices`). The visual chrome that differs per route group (the
 * navigation sidebar, the centered frame) lives in that group's layout, see
 * `AppShell`.
 */
export function LayoutBody({ locale, children }: LayoutBodyProps) {
    return (
        <>
            {/* Kept above <Providers> and {children} so an unauthorized throw bubbles
                straight to app/global-error.tsx, past every segment-level error.tsx. */}
            <SessionUnauthorizedBoundaryTrigger />
            {/* Wraps <Providers> so trees portaled from providers (e.g. snackbar content from
                SnackbarProvider) can still call the progress-aware `useRouter`. */}
            <RouteProgressBar
                height="2px"
                color="var(--color-firefly-brand)"
                options={{ showSpinner: false }}
                shallowRouting
                disableDifferentOrigin
            >
                <Providers locale={locale}>
                    <HomeSessionCoordinator>
                        <div className="relative z-10">
                            {children}

                            {/* Overlay trees loaded via next/dynamic, isolated in their own boundary:
                                a chunk-load failure here must fail closed (overlay just doesn't
                                appear) instead of taking the page content above down with it. */}
                            <SilentErrorBoundary>
                                <Modals />
                            </SilentErrorBoundary>
                            <DirectMessagePanelHost />
                            <AppServices />
                        </div>
                        <AppWalletService />
                    </HomeSessionCoordinator>
                </Providers>
            </RouteProgressBar>
            <SilentErrorBoundary>
                <BeforeUnload />
            </SilentErrorBoundary>
        </>
    );
}
