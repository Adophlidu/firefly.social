/// @vitest-environment jsdom

import { SnackbarProvider, useSnackbar } from '@dimensiondev/ui/Snackbar';
import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let container: HTMLDivElement;
let root: Root;
let enqueue: ((message: ReactNode) => void) | null = null;

function Probe() {
    const { enqueueSnackbar } = useSnackbar();
    // `content` mirrors how the wallet enqueues — its own card, no built-in chrome — and
    // keeps this test clear of the Lingui provider that SnackbarContent needs.
    enqueue = (message: ReactNode) =>
        enqueueSnackbar(message, { autoHide: false, content: (_key, content) => createElement('span', null, content) });
    return null;
}

function render(maxSnack?: number) {
    act(() => {
        root.render(
            createElement(
                SnackbarProvider,
                {
                    maxSnack,
                    anchorOrigin: { vertical: 'top', horizontal: 'center' },
                    autoHideDuration: 4000,
                    classes: {},
                },
                createElement(Probe),
            ),
        );
    });
}

/**
 * Text of the cards that are still open. A closed card only leaves the DOM once Headless
 * UI's leave transition ends, which jsdom cannot run on demand, so the ones marked
 * `data-leave` are filtered out instead.
 */
function openMessages(): string[] {
    return [...container.querySelectorAll<HTMLElement>('[data-snackbar-container] > *')]
        .filter((node) => !node.hasAttribute('data-leave'))
        .map((node) => node.textContent ?? '');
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
    enqueue = null;
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

describe('SnackbarProvider maxSnack', () => {
    it('keeps every snackbar when maxSnack is omitted', () => {
        render();

        act(() => {
            enqueue?.('first');
            enqueue?.('second');
        });
        act(() => enqueue?.('third'));

        expect(openMessages()).toEqual(['first', 'second', 'third']);
    });

    it('closes the oldest snackbar once the limit is exceeded', () => {
        render(2);

        act(() => {
            enqueue?.('first');
            enqueue?.('second');
        });
        expect(openMessages()).toEqual(['first', 'second']);

        act(() => enqueue?.('third'));

        expect(openMessages()).toEqual(['second', 'third']);
    });

    it('does not re-close a card that is already leaving', () => {
        render(1);

        act(() => enqueue?.('first'));
        act(() => enqueue?.('second'));
        // `first` is leaving, so it no longer occupies a slot: `second` stays open until
        // `third` arrives and pushes it out in turn.
        expect(openMessages()).toEqual(['second']);

        act(() => enqueue?.('third'));
        expect(openMessages()).toEqual(['third']);
    });
});
