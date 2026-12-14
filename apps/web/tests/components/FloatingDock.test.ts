/// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const tooltipPropsSpy = vi.hoisted(() => vi.fn());

vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children, content, disabled }: { children: ReactNode; content: ReactNode; disabled?: boolean }) => {
        tooltipPropsSpy({ content, disabled });
        // Mirror packages/ui/src/Tooltip.tsx: returning children bare when !content would remount them.
        if (!content) return children;
        return createElement('span', { 'data-tooltip-wrapper': 'true' }, children);
    },
}));
vi.mock('#/hooks/useHasPainted.js', () => ({ useHasPainted: () => true }));

import { FloatingDock, type FloatingDockProps } from '#/components/FloatingDock.js';
import { resetDockStoreForTest, useDockStore } from '#/store/useDockStore.js';

function createProps(overrides: Partial<FloatingDockProps> = {}): FloatingDockProps {
    return {
        viewportWidth: 1440,
        sidebarRight: 289,
        showWallet: true,
        showChat: true,
        showGroupChat: false,
        dmChip: null,
        expandedIds: [],
        chatBadge: { isStreaming: false, hasUnreadReply: false },
        onToggleWallet: vi.fn(),
        onToggleChat: vi.fn(),
        onChatIntent: vi.fn(),
        onToggleGroupChat: vi.fn(),
        onToggleDm: vi.fn(),
        ...overrides,
    };
}

beforeEach(() => {
    tooltipPropsSpy.mockClear();
    resetDockStoreForTest();
});

afterEach(() => {
    cleanup();
    resetDockStoreForTest();
});

describe('FloatingDock', () => {
    test('renders nothing when no module slots are available', () => {
        render(createElement(FloatingDock, createProps({ showWallet: false, showChat: false, showGroupChat: false })));
        expect(screen.queryByRole('toolbar', { name: 'Quick dock' })).toBeNull();
    });

    test('renders Wallet, AI, optional Group Chat, and ephemeral DM chip in fixed order', () => {
        render(
            createElement(
                FloatingDock,
                createProps({
                    showGroupChat: true,
                    dmChip: { label: 'Conversation with Alice', name: 'Alice' },
                    expandedIds: ['wallet', 'chat'],
                }),
            ),
        );

        const toolbar = screen.getByRole('toolbar', { name: 'Quick dock' });
        const buttons = Array.from(toolbar.querySelectorAll('button')).map((btn) => btn.getAttribute('aria-label'));
        expect(buttons).toEqual([
            'Drag dock horizontally',
            'Firefly Wallet',
            'Firefly AI',
            'Group Chat',
            'Conversation with Alice',
        ]);

        expect(screen.getByRole('button', { name: 'Firefly Wallet' }).getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByRole('button', { name: 'Firefly AI' }).getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByRole('button', { name: 'Group Chat' }).getAttribute('aria-pressed')).toBe('false');
    });

    test('triggers module toggles on normal click and warms up AI chunk on pointer enter / focus', () => {
        const props = createProps({ showGroupChat: true, dmChip: { label: 'Conversation with Alice', name: 'Alice' } });
        render(createElement(FloatingDock, props));

        fireEvent.click(screen.getByRole('button', { name: 'Firefly Wallet' }));
        expect(props.onToggleWallet).toHaveBeenCalledOnce();

        const aiButton = screen.getByRole('button', { name: 'Firefly AI' });
        fireEvent.pointerEnter(aiButton);
        expect(props.onChatIntent).toHaveBeenCalledOnce();
        fireEvent.click(aiButton);
        expect(props.onToggleChat).toHaveBeenCalledOnce();

        fireEvent.click(screen.getByRole('button', { name: 'Group Chat' }));
        expect(props.onToggleGroupChat).toHaveBeenCalledOnce();

        fireEvent.click(screen.getByRole('button', { name: 'Conversation with Alice' }));
        expect(props.onToggleDm).toHaveBeenCalledOnce();
    });

    test('suppresses icon click when dragged more than 5px horizontally and clamps position', () => {
        useDockStore.getState().setDockWidth(160);
        const props = createProps();
        render(createElement(FloatingDock, props));

        const toolbar = screen.getByRole('toolbar', { name: 'Quick dock' });
        const walletBtn = screen.getByRole('button', { name: 'Firefly Wallet' });

        fireEvent.pointerDown(walletBtn, { button: 0, isPrimary: true, pointerId: 1, clientX: 1300, clientY: 800 });
        fireEvent.pointerMove(toolbar, { pointerId: 1, clientX: 1100, clientY: 500 });
        fireEvent.pointerUp(toolbar, { pointerId: 1, clientX: 1100, clientY: 500 });
        fireEvent.click(walletBtn);

        expect(props.onToggleWallet).not.toHaveBeenCalled();
        expect(useDockStore.getState().dockX).toBe(1440 - 16 - 160 - 200);
    });

    test('renders streaming and unread reply badges on the Firefly AI Dock button', () => {
        const { rerender } = render(
            createElement(FloatingDock, createProps({ chatBadge: { isStreaming: true, hasUnreadReply: false } })),
        );
        expect(screen.getByLabelText('Replying…')).toBeTruthy();
        expect(screen.queryByLabelText('New reply')).toBeNull();

        rerender(createElement(FloatingDock, createProps({ chatBadge: { isStreaming: false, hasUnreadReply: true } })));
        expect(screen.queryByLabelText('Replying…')).toBeNull();
        expect(screen.getByLabelText('New reply')).toBeTruthy();
    });

    test('measures dockWidth when viewportWidth transitions from 0 to >0 while slots are already available', () => {
        const rectSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
            width: 148,
            height: 56,
            top: 0,
            left: 0,
            right: 148,
            bottom: 56,
            x: 0,
            y: 0,
            toJSON: () => ({}),
        });

        try {
            const { rerender } = render(createElement(FloatingDock, createProps({ viewportWidth: 0 })));
            expect(screen.queryByRole('toolbar', { name: 'Quick dock' })).toBeNull();
            expect(useDockStore.getState().dockWidth).toBe(0);

            rerender(createElement(FloatingDock, createProps({ viewportWidth: 1440 })));
            expect(screen.getByRole('toolbar', { name: 'Quick dock' })).toBeTruthy();
            expect(useDockStore.getState().dockWidth).toBe(148);
        } finally {
            rectSpy.mockRestore();
        }
    });

    test('disables Tooltips during drag without unmounting or remounting Dock buttons', () => {
        useDockStore.getState().setDockWidth(160);
        render(createElement(FloatingDock, createProps()));

        const toolbar = screen.getByRole('toolbar', { name: 'Quick dock' });
        const walletBtnBefore = screen.getByRole('button', { name: 'Firefly Wallet' });

        fireEvent.pointerDown(walletBtnBefore, {
            button: 0,
            isPrimary: true,
            pointerId: 1,
            clientX: 1300,
            clientY: 800,
        });
        fireEvent.pointerMove(toolbar, { pointerId: 1, clientX: 1150, clientY: 800 });

        const walletBtnDuring = screen.getByRole('button', { name: 'Firefly Wallet' });
        expect(walletBtnDuring).toBe(walletBtnBefore);
        expect(tooltipPropsSpy).toHaveBeenCalledWith(
            expect.objectContaining({ content: 'Firefly Wallet', disabled: true }),
        );

        fireEvent.pointerUp(toolbar, { pointerId: 1, clientX: 1150, clientY: 800 });
        const walletBtnAfter = screen.getByRole('button', { name: 'Firefly Wallet' });
        expect(walletBtnAfter).toBe(walletBtnBefore);
    });
});
