'use client';

import { Loading } from '@dimensiondev/ui/Loading';
import { Trans } from '@lingui/react/macro';
import {
    createMemoryHistory,
    createRootRoute,
    createRoute,
    createRouter,
    RouterProvider,
} from '@tanstack/react-router';
import { first } from 'lodash-es';
import { memo, useEffect, useMemo } from 'react';

import { NoAvailableWallet } from '#/components/Tips/NoAvailableWallet.js';
import {
    CloseTipsOnSuccessContext,
    OpenTipsModalContext,
    RootView,
    TipsSuccessContext,
} from '#/components/Tips/views/RootView.js';
import { SuccessView } from '#/components/Tips/views/SuccessView.js';
import { TipsAmountView } from '#/components/Tips/views/TipsAmountView.js';
import { TipsRecipientListView } from '#/components/Tips/views/TipsRecipientListView.js';
import { TokenSelectorView } from '#/components/Tips/views/TokenSelectorView.js';
import { TipsRoutePath } from '#/helpers/tipsFlow.js';
import type { TipsSuccessResult } from '#/modals/TipsModal/refs.js';

export const TipsModelRouter = memo<{
    onClose: () => void;
    onSuccess?: (result: TipsSuccessResult) => Promise<void> | void;
    closeOnSuccess?: boolean;
    open: boolean;
    initialEntries?: TipsRoutePath[];
}>(({ onClose, onSuccess, closeOnSuccess = false, open, initialEntries = [TipsRoutePath.LOADING] }) => {
    const router = useMemo(() => {
        const tipsRootRoute = createRootRoute({
            component: RootView,
        });

        const noAvailableWalletRoute = createRoute({
            getParentRoute: () => tipsRootRoute,
            path: TipsRoutePath.NO_AVAILABLE_WALLET,
            component: NoAvailableWallet,
        });

        const amountRoute = createRoute({
            getParentRoute: () => tipsRootRoute,
            path: TipsRoutePath.AMOUNT,
            component: TipsAmountView,
            beforeLoad: () => {
                return {
                    title: <Trans>Send a tip</Trans>,
                };
            },
        });

        const tokenSelectRoute = createRoute({
            getParentRoute: () => tipsRootRoute,
            path: TipsRoutePath.SELECT_TOKEN,
            component: TokenSelectorView,
            beforeLoad: () => {
                return {
                    title: <Trans>Send a tip</Trans>,
                };
            },
        });

        const recipientSelectRoute = createRoute({
            getParentRoute: () => tipsRootRoute,
            path: TipsRoutePath.SELECT_RECIPIENT,
            component: TipsRecipientListView,
            beforeLoad: () => {
                return {
                    title: <Trans>Send a tip</Trans>,
                };
            },
        });

        const loadingRoute = createRoute({
            getParentRoute: () => tipsRootRoute,
            path: TipsRoutePath.LOADING,
            // eslint-disable-next-line react/no-unstable-nested-components
            component: () => <Loading className="!min-h-[156px]" />,
        });

        const successRoute = createRoute({
            getParentRoute: () => tipsRootRoute,
            path: TipsRoutePath.SUCCESS,
            component: SuccessView,
        });

        const routeTree = tipsRootRoute.addChildren([
            amountRoute,
            noAvailableWalletRoute,
            tokenSelectRoute,
            loadingRoute,
            successRoute,
            recipientSelectRoute,
        ]);

        const memoryHistory = createMemoryHistory({
            initialEntries: initialEntries && initialEntries.length > 0 ? [...initialEntries] : [TipsRoutePath.LOADING],
        });

        return createRouter({
            routeTree,
            history: memoryHistory,
            defaultPendingMinMs: 0,
        });
    }, [initialEntries]);

    useEffect(() => {
        const firstPath = first(initialEntries);
        if (!open || !firstPath) return;

        if (router.state.location.pathname !== firstPath) {
            router.navigate({ to: firstPath, replace: true });
        } else if (!router.state.matches.length) {
            // Opening the modal builds a new router, and RouterProvider only loads the one it
            // mounted with. Without this the new router stays unloaded and the modal renders nothing.
            void router.load();
        }
    }, [open, initialEntries, router]);

    return (
        <OpenTipsModalContext.Provider value={open}>
            <CloseTipsOnSuccessContext.Provider value={closeOnSuccess}>
                <TipsSuccessContext.Provider value={onSuccess}>
                    <RouterProvider router={router} context={{ onClose }} />
                </TipsSuccessContext.Provider>
            </CloseTipsOnSuccessContext.Provider>
        </OpenTipsModalContext.Provider>
    );
});
