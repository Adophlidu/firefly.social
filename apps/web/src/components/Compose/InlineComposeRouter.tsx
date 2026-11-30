'use client';

import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet } from '@tanstack/react-router';

import { CropMediaPage } from '#/components/Compose/CropMediaPage.js';
import { InlineComposeBody } from '#/components/Compose/InlineComposeBody.js';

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

    return createRouter({
        routeTree: rootRoute.addChildren([composeRoute, cropRoute]),
        history: createMemoryHistory({ initialEntries: ['/'] }),
        defaultPendingMinMs: 200,
        defaultPendingComponent: InlineComposeBody,
    });
}
