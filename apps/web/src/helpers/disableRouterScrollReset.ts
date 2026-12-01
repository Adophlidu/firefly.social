import type { AnyRouter } from '@tanstack/react-router';

/**
 * Stop an in-page memory router from scrolling the window to the top. TanStack resets the window
 * scroll on every render of its routes, including each time a `RouterProvider` mounts, so a composer
 * that remounts its router would jump the host page. Set after creation on purpose: passed to
 * `createRouter`, the option would also switch the whole page's `history.scrollRestoration` to manual.
 */
export function disableRouterScrollReset<T extends AnyRouter>(router: T): T {
    router.update({ ...router.options, scrollRestoration: () => false });
    return router;
}
