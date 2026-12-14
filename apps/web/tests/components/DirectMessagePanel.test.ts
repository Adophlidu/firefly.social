/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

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
const minimized: DockPlacement = { type: 'minimized' };
const panelPlacement: DockPlacement = { type: 'panel', column: 0, left: 1039, bottom: 92 };

interface PanelOverrides {
    openRequestId?: number;
    target?: DirectMessagePanelTarget;
    placement?: DockPlacement;
    onMinimize?: () => void;
    onClose?: () => void;
}

function panel(overrides: PanelOverrides = {}) {
    return createElement(DirectMessagePanel, {
        openRequestId: 1,
        target: alice,
        placement: panelPlacement,
        onMinimize: vi.fn(),
        onClose: vi.fn(),
        ...overrides,
    });
}

function frame() {
    return screen.getByTitle<HTMLIFrameElement>('Firefly Messages');
}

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
        expect(after).not.toBe(before);
    });

    test('keeps the iframe mounted when minimized and notifies visibility changes', () => {
        const { rerender } = render(panel());
        const before = frame();
        const target = spyOnFramePostMessage();

        rerender(panel({ placement: minimized }));
        expect(frame()).toBe(before);
        expect(frame().tabIndex).toBe(-1);

        rerender(panel());
        expect(frame().tabIndex).toBe(0);
        expect(visibilityMessages(target).map((message) => message.visible)).toEqual([false, true]);
        expect(visibilityMessages(target)[0]?.type).toBe('dm-panel-visibility');
    });

    test('hides without unmounting when hidden and notifies the app', () => {
        const { rerender } = render(panel());
        const before = frame();
        const target = spyOnFramePostMessage();

        rerender(panel({ placement: hidden }));
        expect(frame()).toBe(before);
        expect(screen.getByRole('region', { hidden: true }).hasAttribute('inert')).toBe(true);
        expect(frame().tabIndex).toBe(-1);

        rerender(panel());
        expect(screen.getByRole('region').hasAttribute('inert')).toBe(false);
        expect(frame().tabIndex).toBe(0);
        expect(visibilityMessages(target).map((message) => message.visible)).toEqual([false, true]);
    });

    test('repeats the current visibility once the frame has loaded', () => {
        render(panel({ placement: minimized }));
        const target = spyOnFramePostMessage();

        fireEvent.load(target);

        expect(visibilityMessages(target).map((message) => message.visible)).toEqual([false]);
    });

    test('reports minimize and close to the host', () => {
        const onMinimize = vi.fn();
        const onClose = vi.fn();
        render(panel({ onMinimize, onClose }));

        fireEvent.click(screen.getByRole('button', { name: 'Minimize' }));
        expect(onMinimize).toHaveBeenCalledOnce();

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onClose).toHaveBeenCalledOnce();
    });

    test('positions using resolved left coordinate', () => {
        const { rerender } = render(panel({ placement: { type: 'panel', column: 1, left: 642, bottom: 92 } }));
        expect(screen.getByRole('region').parentElement?.style.transform).toBe('translateX(642px)');

        rerender(panel({ placement: { type: 'panel', column: 0, left: 1039, bottom: 92 } }));
        expect(screen.getByRole('region').parentElement?.style.transform).toBe('translateX(1039px)');
    });
});
