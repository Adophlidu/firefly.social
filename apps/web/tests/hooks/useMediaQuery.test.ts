/// @vitest-environment jsdom

// Lives here rather than in `packages/hooks` because that package has no vitest harness, and
// giving it one means adding a devDependency (a lockfile change). The cost: this import resolves
// through the package `exports` to `dist`, so a bare `vitest run` on this file alone can exercise
// a stale build. `turbo test` runs `^build` first, and so does CI — run the suite through turbo,
// or `pnpm --filter @dimensiondev/hooks build`, before trusting a local single-file run.
import { useIsMedium, useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { act, cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

// The hook caches one `MediaQueryList` per query for the lifetime of the module, so the stub is
// deliberately a thin view over this shared state rather than fresh objects per test: a list
// captured by an earlier test keeps reporting what the current test set up.
const listeners = new Map<string, Set<() => void>>();
const matching = new Set<string>();

function emitChange(query: string) {
    listeners.get(query)?.forEach((listener) => {
        listener();
    });
}

beforeEach(() => {
    listeners.clear();
    matching.clear();
    vi.stubGlobal('matchMedia', (query: string) => ({
        media: query,
        get matches() {
            return matching.has(query);
        },
        addEventListener(_: string, listener: () => void) {
            if (!listeners.has(query)) listeners.set(query, new Set());
            listeners.get(query)!.add(listener);
        },
        removeEventListener(_: string, listener: () => void) {
            listeners.get(query)?.delete(listener);
        },
    }));
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('useMediaQuery', () => {
    test('reports the real match on the first render of a client-mounted subtree', () => {
        // The regression: modals in the deferred `AppModals` cluster mount long after
        // hydration, and picked their shell (mobile Popover vs desktop Modal) from a hook
        // that answered `false` first and the truth one render later. Mounting the wrong
        // dialog and destroying it a render later interrupts the headless-ui enter
        // transition and leaves an invisible backdrop stuck over the page.
        matching.add('(min-width: 619px)');
        const seen: boolean[] = [];

        function Probe() {
            const isMedium = useIsMedium();
            seen.push(isMedium);
            return createElement('div', { 'data-testid': 'value' }, String(isMedium));
        }

        render(createElement(Probe));

        expect(seen[0]).toBe(true);
        expect(seen.every(Boolean)).toBe(true);
        expect(screen.getByTestId('value').textContent).toBe('true');
    });

    test('reports a non-matching query as false without an extra render', () => {
        const seen: boolean[] = [];

        function Probe() {
            const isMedium = useIsMedium();
            seen.push(isMedium);
            return createElement('div', null, String(isMedium));
        }

        render(createElement(Probe));

        expect(seen).toEqual([false]);
    });

    test('tracks later changes of the query', () => {
        function Probe() {
            const matches = useMediaQuery('(min-width: 1280px)');
            return createElement('div', { 'data-testid': 'value' }, String(matches));
        }

        render(createElement(Probe));
        expect(screen.getByTestId('value').textContent).toBe('false');

        act(() => {
            matching.add('(min-width: 1280px)');
            emitChange('(min-width: 1280px)');
        });

        expect(screen.getByTestId('value').textContent).toBe('true');
    });
});
