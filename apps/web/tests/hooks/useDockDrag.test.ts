/// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useDockDrag } from '#/hooks/useDockDrag.js';
import { resetDockStoreForTest, useDockStore } from '#/store/useDockStore.js';

function Harness({
    viewportWidth = 1440,
    sidebarRight = 289,
    dockWidth = 160,
    onAction,
}: {
    viewportWidth?: number;
    sidebarRight?: number;
    dockWidth?: number;
    onAction: () => void;
}) {
    const { left, isDragging, dragHandlers, handleKeyDown, shouldSuppressClick } = useDockDrag({
        viewportWidth,
        sidebarRight,
        dockWidth,
    });

    return createElement(
        'div',
        {
            'data-testid': 'dock',
            'data-left': String(left),
            'data-dragging': String(isDragging),
            ...dragHandlers,
        },
        createElement('button', {
            type: 'button',
            'aria-label': 'Drag dock',
            onKeyDown: handleKeyDown,
        }),
        createElement(
            'button',
            {
                type: 'button',
                'aria-label': 'Wallet',
                onClick: () => {
                    if (shouldSuppressClick()) return;
                    onAction();
                },
            },
            'Wallet',
        ),
    );
}

beforeEach(() => {
    resetDockStoreForTest();
});

afterEach(() => {
    cleanup();
    resetDockStoreForTest();
});

describe('useDockDrag', () => {
    test('treats horizontal movement <= 5px as a click and does not move dockX', () => {
        const onAction = vi.fn();
        render(createElement(Harness, { onAction }));
        const dock = screen.getByTestId('dock');
        const walletBtn = screen.getByRole('button', { name: 'Wallet' });

        fireEvent.pointerDown(walletBtn, { button: 0, isPrimary: true, pointerId: 1, clientX: 1300, clientY: 800 });
        fireEvent.pointerMove(dock, { pointerId: 1, clientX: 1295, clientY: 600 });
        fireEvent.pointerUp(dock, { pointerId: 1, clientX: 1295, clientY: 600 });
        fireEvent.click(walletBtn);

        expect(onAction).toHaveBeenCalledOnce();
        expect(useDockStore.getState().dockX).toBeNull();
        expect(dock.getAttribute('data-left')).toBe(String(1440 - 16 - 160));
    });

    test('treats horizontal movement > 5px as a drag, suppresses click, and clamps to safe bounds', () => {
        const onAction = vi.fn();
        render(createElement(Harness, { onAction }));
        const dock = screen.getByTestId('dock');
        const walletBtn = screen.getByRole('button', { name: 'Wallet' });

        // Start at default left = 1264, drag left by 300px -> 964.
        fireEvent.pointerDown(walletBtn, { button: 0, isPrimary: true, pointerId: 1, clientX: 1300, clientY: 800 });
        fireEvent.pointerMove(dock, { pointerId: 1, clientX: 1000, clientY: 400 });
        expect(dock.getAttribute('data-dragging')).toBe('true');
        expect(dock.getAttribute('data-left')).toBe('964');

        // Drag far past left sidebar (sidebarRight 289 + 16 = 305) -> clamped to 305.
        fireEvent.pointerMove(dock, { pointerId: 1, clientX: 100, clientY: 200 });
        expect(dock.getAttribute('data-left')).toBe('305');

        fireEvent.pointerUp(dock, { pointerId: 1, clientX: 100, clientY: 200 });
        // Click immediately after drag is suppressed.
        fireEvent.click(walletBtn);

        expect(onAction).not.toHaveBeenCalled();
        expect(useDockStore.getState().dockX).toBe(305);
        expect(dock.getAttribute('data-dragging')).toBe('false');

        // Next normal click works again.
        fireEvent.click(walletBtn);
        expect(onAction).toHaveBeenCalledOnce();
    });

    test('supports keyboard nudging (ArrowLeft, ArrowRight, Home, End) within bounds', () => {
        render(createElement(Harness, { onAction: vi.fn() }));
        const grip = screen.getByRole('button', { name: 'Drag dock' });

        act(() => {
            fireEvent.keyDown(grip, { key: 'ArrowLeft' });
        });
        expect(useDockStore.getState().dockX).toBe(1440 - 16 - 160 - 32);

        act(() => {
            fireEvent.keyDown(grip, { key: 'Home' });
        });
        expect(useDockStore.getState().dockX).toBe(289 + 16);

        act(() => {
            fireEvent.keyDown(grip, { key: 'End' });
        });
        expect(useDockStore.getState().dockX).toBe(1440 - 16 - 160);
    });

    test('captures pointer after drag threshold and ends drag cleanly on window blur', () => {
        render(createElement(Harness, { onAction: vi.fn() }));
        const dock = screen.getByTestId('dock');
        const walletBtn = screen.getByRole('button', { name: 'Wallet' });

        const setPointerCapture = vi.fn();
        const releasePointerCapture = vi.fn();
        const hasPointerCapture = vi.fn(() => true);
        Object.assign(dock, { setPointerCapture, releasePointerCapture, hasPointerCapture });

        fireEvent.pointerDown(walletBtn, { button: 0, isPrimary: true, pointerId: 7, clientX: 1300, clientY: 800 });
        expect(setPointerCapture).not.toHaveBeenCalled();

        fireEvent.pointerMove(dock, { pointerId: 7, clientX: 1200, clientY: 800 });
        expect(setPointerCapture).toHaveBeenCalledWith(7);
        expect(dock.getAttribute('data-dragging')).toBe('true');

        // Focus moving into a cross-origin iframe or outside the window blurs window and must clear drag state.
        act(() => {
            window.dispatchEvent(new Event('blur'));
        });
        expect(releasePointerCapture).toHaveBeenCalledWith(7);
        expect(dock.getAttribute('data-dragging')).toBe('false');
    });

    test('ignores secondary pointers and never wedges isDragging on re-entrant press, lostpointercapture, or mouse buttons=0', () => {
        render(createElement(Harness, { onAction: vi.fn() }));
        const dock = screen.getByTestId('dock');
        const walletBtn = screen.getByRole('button', { name: 'Wallet' });

        const setPointerCapture = vi.fn();
        const releasePointerCapture = vi.fn();
        const hasPointerCapture = vi.fn(() => true);
        Object.assign(dock, { setPointerCapture, releasePointerCapture, hasPointerCapture });

        // Begin primary drag.
        fireEvent.pointerDown(walletBtn, { button: 0, isPrimary: true, pointerId: 1, clientX: 1300, clientY: 800 });
        fireEvent.pointerMove(dock, { pointerId: 1, clientX: 1200, clientY: 800 });
        expect(dock.getAttribute('data-dragging')).toBe('true');

        // Secondary finger presses and lifts without moving > 5px -> must be ignored, leaving active drag intact.
        fireEvent.pointerDown(walletBtn, { button: 0, isPrimary: false, pointerId: 2, clientX: 1200, clientY: 800 });
        fireEvent.pointerUp(dock, { pointerId: 2, clientX: 1200, clientY: 800 });
        expect(dock.getAttribute('data-dragging')).toBe('true');

        // Re-entrant primary press (e.g. after a missed pointerup) resets prior drag immediately.
        fireEvent.pointerDown(walletBtn, { button: 0, isPrimary: true, pointerId: 3, clientX: 1200, clientY: 800 });
        expect(releasePointerCapture).toHaveBeenCalledWith(1);
        expect(dock.getAttribute('data-dragging')).toBe('false');
        fireEvent.pointerUp(dock, { pointerId: 3, clientX: 1200, clientY: 800 });
        expect(dock.getAttribute('data-dragging')).toBe('false');

        // lostpointercapture terminates an active drag cleanly.
        fireEvent.pointerDown(walletBtn, { button: 0, isPrimary: true, pointerId: 4, clientX: 1200, clientY: 800 });
        fireEvent.pointerMove(dock, { pointerId: 4, clientX: 1100, clientY: 800 });
        expect(dock.getAttribute('data-dragging')).toBe('true');
        act(() => {
            dock.dispatchEvent(Object.assign(new Event('lostpointercapture'), { pointerId: 4 }));
        });
        expect(dock.getAttribute('data-dragging')).toBe('false');

        // Mouse pointermove with buttons === 0 terminates an active drag cleanly.
        fireEvent.pointerDown(walletBtn, {
            button: 0,
            buttons: 1,
            pointerType: 'mouse',
            isPrimary: true,
            pointerId: 5,
            clientX: 1100,
            clientY: 800,
        });
        fireEvent.pointerMove(dock, { pointerId: 5, pointerType: 'mouse', buttons: 1, clientX: 1000, clientY: 800 });
        expect(dock.getAttribute('data-dragging')).toBe('true');
        act(() => {
            window.dispatchEvent(
                Object.assign(new Event('pointermove'), {
                    pointerId: 5,
                    pointerType: 'mouse',
                    buttons: 0,
                    clientX: 980,
                }),
            );
        });
        expect(dock.getAttribute('data-dragging')).toBe('false');
    });
});
