'use client';

import { Agent, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useSelectedLayoutSegments } from 'next/navigation.js';
import { memo, Suspense } from 'react';

import { useAgent } from '#/components/AgentProvider.js';
import { SilentErrorBoundary } from '#/components/ErrorBoundary/index.js';
import { FireflyWalletOpeningWhenRequested } from '#/components/FireflyWalletOpening.js';
import { IfWalletStackActive } from '#/components/IfWalletStackActive.js';
import { dynamic } from '#/esm/dynamic.js';
import { canMountFireflyWallet } from '#/helpers/canMountFireflyWallet.js';

const IframeBridge = dynamic(() => import('#/components/IframeBridge.js').then((m) => m.IframeBridge), { ssr: false });

const FireflyWallet = dynamic(() => import('#/components/FireflyWallet.js').then((m) => m.FireflyWallet), {
    ssr: false,
    loading: () => <FireflyWalletOpeningWhenRequested />,
});

const FireflyAccountChecker = dynamic(
    () => import('#/components/FireflyAccountChecker.js').then((m) => m.FireflyAccountChecker),
    {
        ssr: false,
    },
);

const NotificationListener = dynamic(
    () => import('#/components/NotificationListener.js').then((m) => m.NotificationListener),
    { ssr: false },
);

/**
 * The browser-only singletons: iframe bridge, notification listener and the
 * Firefly account check (the Firefly wallet is `AppWalletService` below). They live above every route group so
 * a navigation between groups never unmounts them (the wallet renders an
 * iframe with a fixed DOM id, and the router keeps previous groups alive in a
 * hidden bfcache, so a per-group instance would leave duplicates behind).
 *
 * The whiteboard group (signup and the frame, login, redirect and telegram
 * callbacks) renders none of them; signup keeps the account check. The route
 * segments come from the router tree, not from the URL.
 */
export const AppServices = memo(function AppServices() {
    const agent = useAgent();
    const segments = useSelectedLayoutSegments();
    if (agent === Agent.FireflyApp) return null;

    const isWhiteboard = segments[0] === '(whiteboard)';
    const isInternalWhiteboard = isWhiteboard && segments[1] === '(internal)';

    return (
        <>
            {envs.external.NEXT_PUBLIC_FORCE_SIGNUP === STATUS.Enabled && !isInternalWhiteboard ? (
                <SilentErrorBoundary>
                    <FireflyAccountChecker />
                </SilentErrorBoundary>
            ) : null}

            {!isWhiteboard ? (
                <>
                    {envs.external.NEXT_PUBLIC_IFRAME_BRIDGE === STATUS.Enabled ? (
                        <SilentErrorBoundary>
                            <IframeBridge />
                        </SilentErrorBoundary>
                    ) : null}
                    {/* delay render */}
                    <SilentErrorBoundary>
                        <Suspense>
                            <NotificationListener />
                        </Suspense>
                    </SilentErrorBoundary>
                </>
            ) : null}
        </>
    );
});

/**
 * The Firefly wallet panel, mounted by `LayoutBody` outside the `relative z-10`
 * page wrapper: modals portal to <body> at z-modal (40), and the open wallet
 * panel (z-50) must sit above them, e.g. the transaction review that a lucky
 * drop opens from inside the compose modal. Inside the wrapper its z-index
 * would be capped at the wrapper's z-10.
 *
 * FireflyWallet requires a Firefly login (which activates the wallet stack at
 * boot) and pulls AppKit controllers, so keep it unmounted until the wallet
 * stack is active.
 */
export const AppWalletService = memo(function AppWalletService() {
    const agent = useAgent();
    const segments = useSelectedLayoutSegments();
    // The dock reads the same condition (useWalletDockPresence) to know whether the wallet is here.
    if (!canMountFireflyWallet(agent, segments)) return null;

    return (
        // Until the wallet can mount, a requested open (a ?trade= link, an early click) shows the
        // drawer as opening instead of nothing.
        <IfWalletStackActive fallback={<FireflyWalletOpeningWhenRequested />}>
            <SilentErrorBoundary>
                <Suspense fallback={<FireflyWalletOpeningWhenRequested />}>
                    <FireflyWallet />
                </Suspense>
            </SilentErrorBoundary>
        </IfWalletStackActive>
    );
});
