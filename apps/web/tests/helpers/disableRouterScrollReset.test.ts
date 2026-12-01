import { createMemoryHistory, createRootRoute, createRouter } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';

import { disableRouterScrollReset } from '#/helpers/disableRouterScrollReset.js';

function createTestRouter() {
    return createRouter({
        routeTree: createRootRoute(),
        history: createMemoryHistory({ initialEntries: ['/'] }),
    });
}

describe('disableRouterScrollReset', () => {
    it('opts the router out of the scroll reset', () => {
        const router = disableRouterScrollReset(createTestRouter());
        const restore = router.options.scrollRestoration;
        expect(typeof restore).toBe('function');
        expect(typeof restore === 'function' && restore({ location: router.latestLocation })).toBe(false);
    });

    it('keeps the other options', () => {
        const router = createTestRouter();
        const { routeTree, history } = router.options;
        disableRouterScrollReset(router);
        expect(router.options.routeTree).toBe(routeTree);
        expect(router.options.history).toBe(history);
    });

    it('leaves the page scroll restoration alone', () => {
        if (typeof history === 'undefined') return;
        const before = history.scrollRestoration;
        disableRouterScrollReset(createTestRouter());
        expect(history.scrollRestoration).toBe(before);
    });
});
