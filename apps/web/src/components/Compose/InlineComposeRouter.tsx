'use client';

import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet } from '@tanstack/react-router';

import { CropMediaPage } from '#/components/Compose/CropMediaPage.js';
import { InlineComposeBody } from '#/components/Compose/InlineComposeBody.js';
import { disableRouterScrollReset } from '#/helpers/disableRouterScrollReset.js';

/** The inline composer's own router: the compose view and the crop editor, no drafts. */
export function createInlineComposeRouter() {
    const rootRoute = createRootRoute({ component: Outlet });
    const composeRoute = createRoute({
        getParentRoute: () => rootRoute,
        path: '/',
        component: InlineComposeBody,
    });
    const cropRoute = createRoute({
        getParentRoute: () => rootRoute,
        path: 'crop',
        component: CropMediaPage,
    });

    // The router remounts each time the composer takes the stores back (after a send or the modal closes).
    return disableRouterScrollReset(
        createRouter({
            routeTree: rootRoute.addChildren([composeRoute, cropRoute]),
            history: createMemoryHistory({ initialEntries: ['/'] }),
            defaultPendingMinMs: 200,
            defaultPendingComponent: InlineComposeBody,
        }),
    );
}
