'use client';

import { Modal } from '@dimensiondev/ui/Modal';
import { ModalPanel } from '@dimensiondev/ui/ModalPanel';
import {
    createMemoryHistory,
    createRootRoute,
    createRoute,
    createRouter,
    Outlet,
    useRouter,
} from '@tanstack/react-router';
import { memo } from 'react';

import { CropMediaPage } from '#/components/Compose/CropMediaPage.js';
import { InlineComposeBody } from '#/components/Compose/InlineComposeBody.js';
import { disableRouterScrollReset } from '#/helpers/disableRouterScrollReset.js';

/** The editing view stays mounted under every route, so the crop editor opens over it. */
function InlineComposeRoot() {
    return (
        <>
            <InlineComposeBody />
            <Outlet />
        </>
    );
}

/**
 * The crop editor draws a `ModalTitle`, which only renders inside a headlessui `Dialog`; the inline
 * composer sits on the page, so the editor opens in a modal of its own (FW-8476).
 */
const InlineCropMediaModal = memo(function InlineCropMediaModal() {
    const { history } = useRouter();
    return (
        <Modal open onClose={() => history.back()}>
            <ModalPanel className="overflow-hidden md:w-[600px]">
                <CropMediaPage />
            </ModalPanel>
        </Modal>
    );
});

/** The inline composer's own router: the compose view and the crop editor, no drafts. */
export function createInlineComposeRouter() {
    const rootRoute = createRootRoute({ component: InlineComposeRoot });
    const composeRoute = createRoute({
        getParentRoute: () => rootRoute,
        path: '/',
        component: () => null,
    });
    const cropRoute = createRoute({
        getParentRoute: () => rootRoute,
        path: 'crop',
        component: InlineCropMediaModal,
    });

    // The router remounts each time the composer takes the stores back (after a send or the modal closes).
    return disableRouterScrollReset(
        createRouter({
            routeTree: rootRoute.addChildren([composeRoute, cropRoute]),
            history: createMemoryHistory({ initialEntries: ['/'] }),
        }),
    );
}
