/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push }) }));
vi.mock('@dimensiondev/assets/close.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/messages.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/minus.svg', () => ({ default: () => null }));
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
    isMinimized?: boolean;
    onMinimizedChange?: (isMinimized: boolean) => void;
    onClose?: () => void;
}

function panel(overrides: PanelOverrides = {}) {
    return createElement(DirectMessagePanel, {
        openRequestId: 1,
        target: alice,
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
    push.mockReset();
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

    test('closes the window and navigates to the full page when opening in Messages', () => {
        const onClose = vi.fn();
        render(panel({ onClose }));

        fireEvent.click(screen.getByRole('button', { name: 'Open in Messages' }));

        expect(onClose).toHaveBeenCalledOnce();
        expect(push).toHaveBeenCalledWith('/messages?to=0xa11ce');
    });

    test('closes the window from the close button', () => {
        const onClose = vi.fn();
        render(panel({ onClose }));

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(onClose).toHaveBeenCalledOnce();
    });
});
