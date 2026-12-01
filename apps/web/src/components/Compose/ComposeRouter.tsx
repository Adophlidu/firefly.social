'use client';

import { createMemoryHistory, createRootRoute, createRoute, createRouter } from '@tanstack/react-router';

import { ComposeRouteRoot } from '#/components/Compose/ComposeRouteRoot.js';
import { ComposeUI, Title } from '#/components/Compose/ComposeUI.js';
import { CropMediaPage } from '#/components/Compose/CropMediaPage.js';
import { DraftPage } from '#/components/Compose/DraftPage.js';
import { DraftTabs } from '#/components/Compose/DraftTabs.js';
import { disableRouterScrollReset } from '#/helpers/disableRouterScrollReset.js';

const rootRoute = createRootRoute({
    component: ComposeRouteRoot,
});

const composeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: ComposeUI,
    beforeLoad: () => ({
        title: <Title />,
    }),
});

const draftRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: 'draft',
    component: DraftPage,
    beforeLoad: () => ({
        title: <DraftTabs />,
    }),
});

// Renders its own title bar: the root's slot can't hold the image switcher and Save
const cropRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: 'crop',
    component: CropMediaPage,
});

const routeTree = rootRoute.addChildren([composeRoute, draftRoute, cropRoute]);

const memoryHistory = createMemoryHistory({
    initialEntries: ['/'],
});

export const router = disableRouterScrollReset(
    createRouter({
        routeTree,
        history: memoryHistory,
        defaultPendingMinMs: 200,
        defaultPendingComponent: ComposeUI,
    }),
);
