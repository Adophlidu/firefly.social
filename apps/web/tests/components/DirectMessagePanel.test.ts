/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

// The window shows on its first render instead of one painted frame later.
vi.mock('#/hooks/useHasPainted.js', () => ({ useHasPainted: () => true }));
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
const hidden: DockPlacement = { type: 'hidden' };
const launcher: DockPlacement = { type: 'launcher', index: 0, right: 397, bottom: 16 };

interface PanelOverrides {
    openRequestId?: number;
    target?: DirectMessagePanelTarget;
    placement?: DockPlacement;
    onMinimize?: () => void;
    onRestore?: () => void;
    onClose?: () => void;
}

function panel(overrides: PanelOverrides = {}) {
    return createElement(DirectMessagePanel, {
        openRequestId: 1,
        target: alice,
        placement: { type: 'panel', column: 0 },
        onMinimize: vi.fn(),
        onRestore: vi.fn(),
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

    test('keeps the iframe mounted as a launcher, so restoring costs no reload', () => {
        const { rerender } = render(panel());
        const before = frame();

        rerender(panel({ placement: launcher }));

        expect(screen.getByRole('button', { name: 'Conversation with Alice' })).toBeTruthy();
        expect(frame()).toBe(before);
    });

    // The hidden frame still runs, so without this the DM app would go on marking the
    // conversation read while the user is looking at something else entirely.
    test('tells the embedded app when the window becomes a launcher and a panel again', () => {
        const { rerender } = render(panel());
        const target = spyOnFramePostMessage();

        rerender(panel({ placement: launcher }));
        rerender(panel());

        expect(visibilityMessages(target).map((message) => message.visible)).toEqual([false, true]);
        expect(visibilityMessages(target)[0]?.type).toBe('dm-panel-visibility');
    });

    // Hidden by the dock layout: same deal as a launcher, but nothing is shown at all.
    test('hides without unmounting when the dock has no room for it, and tells the app', () => {
        const { rerender } = render(panel());
        const before = frame();
        const target = spyOnFramePostMessage();

        rerender(panel({ placement: hidden }));

        expect(frame()).toBe(before);
        // Slid away and inert, still mounted (jsdom runs no transition).
        expect(screen.getByRole('region', { hidden: true }).hasAttribute('inert')).toBe(true);
        expect(screen.queryByRole('button', { name: 'Conversation with Alice' })).toBeNull();
        expect(frame().tabIndex).toBe(-1);

        rerender(panel());

        expect(screen.getByRole('region').hasAttribute('inert')).toBe(false);
        expect(frame().tabIndex).toBe(0);
        expect(visibilityMessages(target).map((message) => message.visible)).toEqual([false, true]);
    });

    test('repeats the current visibility once the frame has loaded', () => {
        render(panel({ placement: launcher }));
        const target = spyOnFramePostMessage();

        fireEvent.load(target);

        expect(visibilityMessages(target).map((message) => message.visible)).toEqual([false]);
    });

    test('reports minimize, launcher restore and close to the host, which owns the window state', () => {
        const onMinimize = vi.fn();
        const onRestore = vi.fn();
        const onClose = vi.fn();
        const { rerender } = render(panel({ onMinimize, onRestore, onClose }));

        fireEvent.click(screen.getByRole('button', { name: 'Minimize' }));
        expect(onMinimize).toHaveBeenCalledOnce();

        // Close now lives in the expanded title bar: the launcher has none.
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onClose).toHaveBeenCalledOnce();

        rerender(panel({ placement: launcher, onMinimize, onRestore, onClose }));
        const restoreButton = screen.getByRole('button', { name: 'Conversation with Alice' });
        expect(restoreButton.parentElement?.querySelector('[aria-label="Close"]')).toBeNull();
        fireEvent.click(restoreButton);
        expect(onRestore).toHaveBeenCalledOnce();
    });

    test('names the embedded app in the expanded header, like the wallet drawer', () => {
        render(panel());

        expect(screen.getByText('Firefly Message')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Conversation with Alice' })).toBeNull();
    });

    test('sits in the column the dock resolved', () => {
        const { rerender } = render(panel({ placement: { type: 'panel', column: 1 } }));

        // The window's column is moved into place by transform, from the dock's inset edge.
        expect(screen.getByRole('region').parentElement?.style.transform).toBe('translateX(-397px)');

        rerender(panel({ placement: { type: 'panel', column: 0 } }));
        expect(screen.getByRole('region').parentElement?.style.transform).toBe('translateX(0px)');
    });

    test('puts the launcher at the stack position the dock resolved, with the peer avatar', () => {
        render(panel({ placement: { type: 'launcher', index: 1, right: 0, bottom: 136 } }));

        const button = screen.getByRole('button', { name: 'Conversation with Alice' });
        const item = button.parentElement as HTMLElement;
        // Moved from the stack's corner (above a page's bottom bar) by transform.
        expect(item.style.transform).toBe('translate(0px, -136px)');
        expect(button.textContent).toBe('A');
    });
});
