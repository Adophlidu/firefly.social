'use client';

import { createMemoryHistory, createRootRoute, createRoute, createRouter } from '@tanstack/react-router';

import { ComposeRouteRoot } from '#/components/Compose/ComposeRouteRoot.js';
import { ComposeUI, Title } from '#/components/Compose/ComposeUI.js';
import { DraftPage } from '#/components/Compose/DraftPage.js';
import { DraftTabs } from '#/components/Compose/DraftTabs.js';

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

const routeTree = rootRoute.addChildren([composeRoute, draftRoute]);

const memoryHistory = createMemoryHistory({
    initialEntries: ['/'],
});

export const router = createRouter({
    routeTree,
    history: memoryHistory,
    defaultPendingMinMs: 200,
    defaultPendingComponent: ComposeUI,
});
