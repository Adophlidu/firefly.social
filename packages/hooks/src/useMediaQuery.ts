import { useSyncExternalStore } from 'react';

interface MediaQueryStore {
    subscribe: (onStoreChange: () => void) => () => void;
    getSnapshot: () => boolean;
}

/**
 * One store — and one `MediaQueryList` — per query, shared by every subscriber.
 *
 * `getSnapshot` runs on each render of each consumer, and this hook has dozens of them (per-post
 * feed components among them), so calling `matchMedia` there would re-parse the query string
 * once per subscriber per render pass. Caching the functions also keeps their identity stable,
 * which is what stops `useSyncExternalStore` from tearing its subscription down and setting it
 * up again after every render.
 *
 * The `MediaQueryList` itself is created on first use rather than up front, so importing this
 * module — and rendering the hook on the server, where only `getServerSnapshot` runs — never
 * touches `matchMedia`.
 */
const stores = new Map<string, MediaQueryStore>();

function canUseMatchMedia() {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

function getMediaQueryStore(query: string): MediaQueryStore {
    const cached = stores.get(query);
    if (cached) return cached;

    let list: MediaQueryList | undefined;
    const resolve = () => {
        if (!canUseMatchMedia()) return undefined;
        return (list ??= window.matchMedia(query));
    };

    const store: MediaQueryStore = {
        subscribe(onStoreChange) {
            const mql = resolve();
            if (!mql) return () => {};
            mql.addEventListener('change', onStoreChange);
            return () => {
                mql.removeEventListener('change', onStoreChange);
            };
        },
        getSnapshot: () => resolve()?.matches ?? false,
    };
    stores.set(query, store);
    return store;
}

/**
 * `defaultValue` is the server/hydration snapshot only: it keeps the SSR markup and the
 * hydration pass identical (React Error #418). Every render after hydration reads the real
 * match — including the *first* render of a subtree that mounts later on the client
 * (deferred modal clusters, portals, `dynamic(..., { ssr: false })`).
 *
 * That last part is the point of `useSyncExternalStore` here. Reading the match in an effect
 * instead made such a subtree render once with `defaultValue` and only then with the truth,
 * so a component that picks its shell from the result (mobile `Popover` vs desktop `Modal`)
 * mounted the wrong dialog and destroyed it one render later. Doing that to an already-open
 * headless-ui dialog interrupts its enter transition, which leaves the survivor frozen at
 * `data-closed` — an invisible full-screen backdrop that swallows every click on the page.
 *
 * Pass `true` when the first paint should assume the query matches (e.g. desktop-first dialogs).
 *
 * When `window.matchMedia` is missing (jsdom in unit tests), the client snapshot falls back to
 * `defaultValue` instead of throwing — same answer SSR would give, so menus that branch on
 * `useIsMedium` keep a stable shell in the test environment.
 */
export function useMediaQuery(query: string, defaultValue = false): boolean {
    const { subscribe, getSnapshot } = getMediaQueryStore(query);
    return useSyncExternalStore(
        subscribe,
        () => (canUseMatchMedia() ? getSnapshot() : defaultValue),
        () => defaultValue,
    );
}

export function useIsLarge(constraintType: 'min' | 'max' = 'min') {
    return useMediaQuery(`(${constraintType}-width: 1280px)`);
}

export function useIsMedium(constraintType: 'min' | 'max' = 'min') {
    return useMediaQuery(`(${constraintType}-width: 619px)`);
}

export function useIsSmall(constraintType: 'min' | 'max' = 'min') {
    return useMediaQuery(`(${constraintType}-width: 320px)`);
}
