/// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useDockSidebarRight } from '#/hooks/useDockLayout.js';
import { resetDockStoreForTest, useDockStore } from '#/store/useDockStore.js';

function Harness({ viewportWidth, routeKey = '/posts' }: { viewportWidth: number; routeKey?: string }) {
    useDockSidebarRight(viewportWidth, routeKey);
    return null;
}

describe('useDockSidebarRight', () => {
    const observedElements: Element[] = [];
    let resizeObserverInstances = 0;
    let resizeCallback: ResizeObserverCallback | null = null;
    let mutationObserverInstances = 0;
    let originalResizeObserver: typeof ResizeObserver | undefined;
    let originalMutationObserver: typeof MutationObserver | undefined;

    beforeEach(() => {
        resetDockStoreForTest();
        observedElements.length = 0;
        resizeObserverInstances = 0;
        mutationObserverInstances = 0;
        resizeCallback = null;

        originalResizeObserver = globalThis.ResizeObserver;
        originalMutationObserver = globalThis.MutationObserver;

        globalThis.ResizeObserver = class MockResizeObserver {
            constructor(cb: ResizeObserverCallback) {
                resizeObserverInstances += 1;
                resizeCallback = cb;
            }
            observe(target: Element) {
                observedElements.push(target);
            }
            unobserve() {}
            disconnect() {}
        } as unknown as typeof ResizeObserver;

        globalThis.MutationObserver = class MockMutationObserver {
            constructor() {
                mutationObserverInstances += 1;
            }
            observe() {}
            disconnect() {}
            takeRecords() {
                return [];
            }
        } as unknown as typeof MutationObserver;
    });

    afterEach(() => {
        cleanup();
        document.body.innerHTML = '';
        resetDockStoreForTest();
        if (originalResizeObserver) globalThis.ResizeObserver = originalResizeObserver;
        if (originalMutationObserver) globalThis.MutationObserver = originalMutationObserver;
        vi.restoreAllMocks();
    });

    test('does not rebuild observers on viewport resize pixels and observes [data-app-shell]', () => {
        const appShell = document.createElement('div');
        appShell.setAttribute('data-app-shell', 'expanded');
        const sidebar = document.createElement('aside');
        sidebar.setAttribute('data-sidebar', '');
        appShell.appendChild(sidebar);
        document.body.appendChild(appShell);

        let sidebarRight = 289;
        vi.spyOn(sidebar, 'getBoundingClientRect').mockImplementation(
            () =>
                ({
                    width: 289,
                    height: 800,
                    top: 0,
                    left: sidebarRight - 289,
                    right: sidebarRight,
                    bottom: 800,
                    x: sidebarRight - 289,
                    y: 0,
                    toJSON: () => ({}),
                }) as DOMRect,
        );
        vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
            cb(0);
            return 1;
        });

        const { rerender } = render(createElement(Harness, { viewportWidth: 1440 }));
        expect(useDockStore.getState().sidebarRight).toBe(289);
        expect(observedElements).toContain(sidebar);
        expect(observedElements).toContain(appShell);

        const initialResizeCount = resizeObserverInstances;
        const initialMutationCount = mutationObserverInstances;

        // Resizing pixel-by-pixel across positive viewport widths must not tear down/rebuild observers.
        rerender(createElement(Harness, { viewportWidth: 1400 }));
        rerender(createElement(Harness, { viewportWidth: 1320 }));
        expect(resizeObserverInstances).toBe(initialResizeCount);
        expect(mutationObserverInstances).toBe(initialMutationCount);

        // When [data-app-shell] resizes (e.g. media viewer expands shell on 1920px), sidebarRight updates.
        sidebarRight = 616;
        act(() => {
            resizeCallback?.([], {} as ResizeObserver);
        });
        expect(useDockStore.getState().sidebarRight).toBe(616);

        // Attaching the wallet can shift `[data-app-shell]` horizontally via margin without changing
        // its width; sidebarRight must re-measure without recreating observers.
        sidebarRight = 543;
        act(() => {
            useDockStore.setState({
                panels: { wallet: 'expanded', chat: 'closed', groupChat: 'closed', dm: 'closed' },
                walletAttachOverride: 'attached',
            });
        });
        expect(useDockStore.getState().sidebarRight).toBe(543);
        expect(resizeObserverInstances).toBe(initialResizeCount);
        expect(mutationObserverInstances).toBe(initialMutationCount);
    });
});
