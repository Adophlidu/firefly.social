'use client';

import { publishFireflyApiRoot } from '@dimensiondev/auth';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { installFireflyDevKeyFetch } from '@dimensiondev/utils/fireflyDevKey';
import type { ReactNode } from 'react';

import { AppServices, AppWalletService } from '#/components/AppServices.js';
import { AppShell } from '#/components/AppShell.js';
import { ChatMiniPanelHost } from '#/components/ChatMiniPanelHost.js';
import { DirectMessagePanelHost } from '#/components/DirectMessagePanelHost.js';
import { SilentErrorBoundary } from '#/components/ErrorBoundary/index.js';
import { FestiveRoot } from '#/components/Festive/FestiveRoot.js';
import { FloatingDockHost } from '#/components/FloatingDockHost.js';
import { GroupChatMiniPanelHost } from '#/components/GroupChatMiniPanelHost.js';
import { HomeSessionCoordinator } from '#/components/HomeSessionCoordinator.js';
import { PageVisibilityHandler } from '#/components/PageVisibilityHandler.js';
import { Providers } from '#/components/Providers.js';
import { RouteProgressBar } from '#/components/RouteProgressBar.js';
import { SessionUnauthorizedBoundaryTrigger } from '#/components/SessionUnauthorizedBoundaryTrigger.js';
import { SkipToContent } from '#/components/SkipToContent.js';
import { dynamic } from '#/esm/dynamic.js';
import { settings } from '#/settings/index.js';

const Modals = dynamic(() => import('#/modals/index.js').then((m) => m.Modals), { ssr: false });

const BeforeUnload = dynamic(() => import('#/components/Compose/BeforeUnload.js').then((m) => m.BeforeUnload), {
    ssr: false,
});

// At module scope, before any query runs: Firefly API requests that bypass helpers/fetch
// (shared packages, perps) also carry the test-backend key. No-op on the server.
if (envs.external.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE === STATUS.Enabled) installFireflyDevKeyFetch();

// Embedded sub-apps (chat, dm, wallet) share this origin's storage and read this, so they call the
// same Firefly API as this deployment. No-op on the server.
if (typeof window !== 'undefined') publishFireflyApiRoot(settings.FIREFLY_ROOT_URL);

interface LayoutBodyProps {
    locale?: string;
    children: ReactNode;
}

/**
 * Route-agnostic providers, overlays, the browser-only singletons
 * (`AppServices`) and the app shell. The shell (centered frame, navigation
 * sidebar, content column) mounts here, above every route group, and picks
 * its mode from the group segment, so a navigation between groups changes
 * the sidebar in place instead of remounting it; see `AppShell`. The group
 * layouts render only their content column.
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
                    <PageVisibilityHandler />
                    <SkipToContent />
                    <HomeSessionCoordinator>
                        <div className="relative z-10">
                            <AppShell>{children}</AppShell>

                            {/* Overlay trees loaded via next/dynamic, isolated in their own boundary:
                                a chunk-load failure here must fail closed (overlay just doesn't
                                appear) instead of taking the page content above down with it. */}
                            <SilentErrorBoundary>
                                <Modals />
                            </SilentErrorBoundary>
                            <AppServices />
                        </div>
                        {/* The Floating Dock and docked windows sit outside the z-10 wrapper so they
                            paint above page chrome (z-39) and open wallet stays above modals (z-50). */}
                        <FloatingDockHost />
                        <GroupChatMiniPanelHost />
                        <DirectMessagePanelHost />
                        <ChatMiniPanelHost />
                        <AppWalletService />
                        {/* The Christmas skin's layers; renders nothing while the skin is off. */}
                        <SilentErrorBoundary>
                            <FestiveRoot />
                        </SilentErrorBoundary>
                    </HomeSessionCoordinator>
                </Providers>
            </RouteProgressBar>
            <SilentErrorBoundary>
                <BeforeUnload />
            </SilentErrorBoundary>
        </>
    );
}
