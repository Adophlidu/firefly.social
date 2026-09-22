/// @vitest-environment jsdom

import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let container: HTMLDivElement;
let root: Root;

const ITEMS = [
    { value: 'tokens', label: 'Tokens', disabled: true },
    { value: 'transactions', label: 'Transactions' },
    { value: 'activity', label: 'Activity' },
];

function render(value: string) {
    act(() => {
        root.render(
            createElement(
                TabBar,
                { value, onValueChange: () => {} },
                createElement(
                    TabBarList,
                    null,
                    ITEMS.map((item) =>
                        createElement(
                            TabBarItem,
                            { key: item.value, value: item.value, disabled: item.disabled },
                            item.label,
                        ),
                    ),
                ),
            ),
        );
    });
}

function list(): HTMLElement {
    const node = container.querySelector<HTMLElement>('[role="tablist"]');
    if (!node) throw new Error('no tablist rendered');
    return node;
}

function tabs(): HTMLElement[] {
    return [...container.querySelectorAll<HTMLElement>('[role="tab"]')];
}

/** Where the browser would put focus on Tab: the one element in the strip with tabIndex 0. */
function tabStop(): HTMLElement | undefined {
    return [list(), ...tabs()].find((node) => node.tabIndex === 0);
}

beforeEach(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
});

afterEach(() => {
    act(() => root.unmount());
    container.remove();
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

describe('TabBar keyboard reachability', () => {
    it('puts the tab stop on the selected tab when the value matches an item', () => {
        render('activity');

        expect(tabStop()).toBe(tabs()[2]);
        expect(list().tabIndex).toBe(-1);
    });

    it('falls back to the tablist when the value matches no item', () => {
        render('/bet/history');

        // No tab owns the stop, so without the fallback the strip would be unreachable.
        expect(tabs().every((tab) => tab.tabIndex === -1)).toBe(true);
        expect(tabStop()).toBe(list());
    });

    it('moves focus from the tablist to the first enabled tab', () => {
        render('/bet/history');

        act(() => list().focus());

        // `tokens` is disabled, so the first reachable tab is `transactions`.
        expect(document.activeElement).toBe(tabs()[1]);
    });
});
