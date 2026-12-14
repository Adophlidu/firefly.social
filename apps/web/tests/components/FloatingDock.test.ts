/// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children: ReactNode }) => children,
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

        fireEvent.pointerDown(walletBtn, { button: 0, pointerId: 1, clientX: 1300, clientY: 800 });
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
});
