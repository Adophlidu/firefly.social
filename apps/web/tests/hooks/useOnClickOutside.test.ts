/// @vitest-environment jsdom
import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, useRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

function Probe({ onOutside }: { onOutside: () => void }) {
    const ref = useRef<HTMLDivElement>(null);
    useOnClickOutside(ref, onOutside);
    return createElement('div', null, [
        createElement('div', { key: 'inside', ref, 'data-testid': 'inside' }, 'inside'),
        createElement('div', { key: 'outside', 'data-testid': 'outside' }, 'outside'),
    ]);
}

function MultiProbe({ onOutside }: { onOutside: () => void }) {
    const firstRef = useRef<HTMLDivElement>(null);
    const secondRef = useRef<HTMLDivElement>(null);
    useOnClickOutside([firstRef, secondRef], onOutside);
    return createElement('div', null, [
        createElement('div', { key: 'first', ref: firstRef, 'data-testid': 'first' }, 'first'),
        createElement('div', { key: 'second', ref: secondRef, 'data-testid': 'second' }, 'second'),
        createElement('div', { key: 'outside', 'data-testid': 'outside' }, 'outside'),
    ]);
}

afterEach(cleanup);

describe('useOnClickOutside', () => {
    test('fires on mousedown outside the ref and ignores mousedown inside', () => {
        const onOutside = vi.fn();
        render(createElement(Probe, { onOutside }));

        fireEvent.mouseDown(screen.getByTestId('inside'));
        expect(onOutside).not.toHaveBeenCalled();

        fireEvent.mouseDown(screen.getByTestId('outside'));
        expect(onOutside).toHaveBeenCalledTimes(1);
    });

    test('treats mousedown inside any of several refs as inside', () => {
        const onOutside = vi.fn();
        render(createElement(MultiProbe, { onOutside }));

        fireEvent.mouseDown(screen.getByTestId('first'));
        fireEvent.mouseDown(screen.getByTestId('second'));
        expect(onOutside).not.toHaveBeenCalled();

        fireEvent.mouseDown(screen.getByTestId('outside'));
        expect(onOutside).toHaveBeenCalledTimes(1);
    });

    test('resolves the node from composedPath when event.target is not a Node', () => {
        const onOutside = vi.fn();
        render(createElement(Probe, { onOutside }));
        const outside = screen.getByTestId('outside');
        const inside = screen.getByTestId('inside');

        const outsideEvent = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
        Object.defineProperty(outsideEvent, 'target', { get: () => window });
        Object.defineProperty(outsideEvent, 'composedPath', { value: () => [outside, document, window] });
        document.dispatchEvent(outsideEvent);
        expect(onOutside).toHaveBeenCalledTimes(1);

        const insideEvent = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
        Object.defineProperty(insideEvent, 'target', { get: () => window });
        Object.defineProperty(insideEvent, 'composedPath', { value: () => [inside, document, window] });
        document.dispatchEvent(insideEvent);
        expect(onOutside).toHaveBeenCalledTimes(1);
    });
});
