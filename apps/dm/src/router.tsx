import { APP_BASE_PATH } from '@dimensiondev/envs/dm';
import { createBrowserHistory, createRouter } from '@tanstack/react-router';

import { routeTree } from '#/routeTree.gen.js';

export function createAppRouter() {
    return createRouter({
        routeTree,
        // apps/web proxies `/dm-iframe` to this app, so the router strips that prefix
        // before matching routes.
        basepath: APP_BASE_PATH,
        history: createBrowserHistory(),
        trailingSlash: 'never',
        defaultPreload: 'viewport',
    });
}

declare module '@tanstack/react-router' {
    interface Register {
        router: ReturnType<typeof createAppRouter>;
    }
}
