/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';

vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children: ReactNode }) => children,
}));

import { DirectMessagePanel } from '#/components/DirectMessagePanel.js';

const alice: DirectMessagePanelTarget = {
    targetUserId: '0xa11ce',
    name: 'Alice',
    handle: 'alice',
};
const bob: DirectMessagePanelTarget = { targetUserId: '0xb0b', name: 'Bob', handle: 'bob' };

interface PanelOverrides {
    openRequestId?: number;
    target?: DirectMessagePanelTarget;
    isHidden?: boolean;
    isMinimized?: boolean;
    onMinimizedChange?: (isMinimized: boolean) => void;
    onClose?: () => void;
}

function panel(overrides: PanelOverrides = {}) {
    return createElement(DirectMessagePanel, {
        openRequestId: 1,
        target: alice,
        isHidden: false,
        isMinimized: false,
        onMinimizedChange: vi.fn(),
        onClose: vi.fn(),
        ...overrides,
    });
}

function frame() {
    return screen.getByTitle<HTMLIFrameElement>('Firefly Messages');
}

/** The visibility envelopes the panel posted into its own iframe. */
function visibilityMessages(target: HTMLIFrameElement) {
    const post = target.contentWindow?.postMessage as unknown as ReturnType<typeof vi.fn>;
    return post.mock.calls.map(([message]) => message as { type: string; visible: boolean });
}

function spyOnFramePostMessage() {
    const target = frame();
    if (target.contentWindow) vi.spyOn(target.contentWindow, 'postMessage').mockImplementation(() => undefined);
    return target;
}

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('DirectMessagePanel', () => {
    test('embeds the DM app aimed at the target', () => {
        render(panel());

        expect(frame().getAttribute('src')).toBe('/dm-iframe?panel=1&to=0xa11ce');
    });

    test('remounts the iframe when the target changes', () => {
        const { rerender } = render(panel());
        const before = frame();

        rerender(panel({ openRequestId: 2, target: bob }));

        const after = frame();
        expect(after.getAttribute('src')).toBe('/dm-iframe?panel=1&to=0xb0b');
        // A new element, not the same frame re-pointed: the DM app reads `?to=` once, at mount.
        expect(after).not.toBe(before);
    });

    test('keeps the iframe mounted while minimized, so restoring costs no reload', () => {
        const { rerender } = render(panel());
        const before = frame();

        rerender(panel({ isMinimized: true }));

        expect(screen.getByText('Alice')).toBeTruthy();
        expect(frame()).toBe(before);
    });

    // The collapsed frame still renders, so without this the DM app would go on marking the
    // conversation read while the user is looking at something else entirely.
    test('tells the embedded app when the window is minimized and restored', () => {
        const { rerender } = render(panel());
        const target = spyOnFramePostMessage();

        rerender(panel({ isMinimized: true }));
        rerender(panel({ isMinimized: false }));

        expect(visibilityMessages(target).map((message) => message.visible)).toEqual([false, true]);
        expect(visibilityMessages(target)[0]?.type).toBe('dm-panel-visibility');
    });

    // Covered by the wallet drawer: same deal as minimized, but the window itself is not shown.
    test('hides under the wallet without unmounting, and tells the app it is not visible', () => {
        const { rerender } = render(panel());
        const before = frame();
        const target = spyOnFramePostMessage();

        rerender(panel({ isHidden: true }));

        expect(frame()).toBe(before);
        expect(screen.getByRole('region', { hidden: true }).classList.contains('hidden')).toBe(true);
        expect(frame().tabIndex).toBe(-1);

        rerender(panel({ isHidden: false }));

        expect(screen.getByRole('region').classList.contains('hidden')).toBe(false);
        expect(frame().tabIndex).toBe(0);
        expect(visibilityMessages(target).map((message) => message.visible)).toEqual([false, true]);
    });

    test('repeats the current visibility once the frame has loaded', () => {
        render(panel({ isMinimized: true }));
        const target = spyOnFramePostMessage();

        fireEvent.load(target);

        expect(visibilityMessages(target).map((message) => message.visible)).toEqual([false]);
    });

    test('reports minimize and restore to the host, which owns the window state', () => {
        const onMinimizedChange = vi.fn();
        const { rerender } = render(panel({ onMinimizedChange }));

        fireEvent.click(screen.getByRole('button', { name: 'Minimize' }));
        expect(onMinimizedChange).toHaveBeenCalledWith(true);

        rerender(panel({ isMinimized: true, onMinimizedChange }));
        fireEvent.click(screen.getByText('Alice'));
        expect(onMinimizedChange).toHaveBeenCalledWith(false);
    });

    test('names the embedded app in the expanded header, like the wallet drawer', () => {
        render(panel());

        expect(screen.getByText('Firefly Message')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    });

    test('closes the window from the minimized bar', () => {
        const onClose = vi.fn();
        render(panel({ isMinimized: true, onClose }));

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(onClose).toHaveBeenCalledOnce();
    });
});
