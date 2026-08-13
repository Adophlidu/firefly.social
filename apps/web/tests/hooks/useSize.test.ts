/// @vitest-environment jsdom
import { useSize } from '@dimensiondev/hooks/useSize';
import { act, render, screen } from '@testing-library/react';
import { createElement, useRef } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

class MockResizeObserver {
    static instances: MockResizeObserver[] = [];
    callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
        MockResizeObserver.instances.push(this);
    }

    observe() {}
    unobserve() {}
    disconnect() {}

    trigger() {
        this.callback([] as unknown as ResizeObserverEntry[], this as unknown as ResizeObserver);
    }
}

function Probe() {
    const ref = useRef<HTMLDivElement>(null);
    const size = useSize(ref);
    return createElement('div', { ref, 'data-testid': 'target' }, `${size.width}x${size.height}`);
}

describe('useSize', () => {
    const originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    let width = 0;
    let height = 0;

    beforeEach(() => {
        width = 200;
        height = 40;
        MockResizeObserver.instances = [];
        vi.stubGlobal('ResizeObserver', MockResizeObserver);
        Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
            configurable: true,
            get: () => width,
        });
        Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
            configurable: true,
            get: () => height,
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        if (originalOffsetWidth) {
            Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalOffsetWidth);
        } else {
            Reflect.deleteProperty(HTMLElement.prototype, 'offsetWidth');
        }
        if (originalOffsetHeight) {
            Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalOffsetHeight);
        } else {
            Reflect.deleteProperty(HTMLElement.prototype, 'offsetHeight');
        }
    });

    test('reads layout size on attach and updates when the element resizes', () => {
        render(createElement(Probe));
        expect(screen.getByTestId('target').textContent).toBe('200x40');

        act(() => {
            width = 400;
            height = 80;
            MockResizeObserver.instances[0]?.trigger();
        });
        expect(screen.getByTestId('target').textContent).toBe('400x80');
    });
});
