/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { DockPlacement } from '#/helpers/resolveDockLayout.js';

vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('#/hooks/useHasPainted.js', () => ({ useHasPainted: () => true }));

import { DockPanel } from '#/components/DockPanel.js';
import { resetDockStoreForTest, useDockStore } from '#/store/useDockStore.js';

const panel: DockPlacement = { type: 'panel', column: 0, left: 1039, bottom: 92 };
const minimized: DockPlacement = { type: 'minimized' };

function Host({ initial }: { initial: DockPlacement }) {
    const [placement, setPlacement] = useState(initial);
    return createElement(
        'div',
        null,
        createElement('button', { type: 'button', 'data-dock-button': 'chat', 'aria-label': 'Firefly AI' }, 'AI'),
        createElement(DockPanel, {
            panelId: 'chat',
            placement,
            label: 'Firefly AI',
            icon: null,
            title: 'Firefly AI',
            onMinimize: () => setPlacement(minimized),
            onClose: vi.fn(),
            children: createElement('input', { 'aria-label': 'Inside' }),
        }),
    );
}

beforeEach(() => {
    resetDockStoreForTest();
});

afterEach(() => {
    cleanup();
    resetDockStoreForTest();
});

describe('DockPanel', () => {
    test('moves keyboard focus back to its Dock button when minimized', () => {
        render(createElement(Host, { initial: panel }));
        const minimize = screen.getByRole('button', { name: 'Minimize' });
        minimize.focus();

        fireEvent.click(minimize);

        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Firefly AI' }));
    });

    test('positions the window using resolved viewport left/bottom coordinates', () => {
        render(
            createElement(DockPanel, {
                panelId: 'chat',
                placement: { type: 'panel', column: 1, left: 642, bottom: 92 },
                label: 'Firefly AI',
                icon: null,
                title: 'Firefly AI',
                onMinimize: vi.fn(),
                children: null,
            }),
        );

        const wrapper = screen.getByRole('region', { name: 'Firefly AI' }).parentElement as HTMLElement;
        expect(wrapper.style.transform).toBe('translateX(642px)');
        expect(wrapper.style.bottom).toContain('92px');
        expect(wrapper.style.height).toContain('--mobile-bottom-bar-height');
    });

    test('records focusPanel when the user interacts with an expanded panel', () => {
        useDockStore.setState({
            panels: { wallet: 'expanded', chat: 'expanded', groupChat: 'closed', dm: 'closed' },
            expandedOrder: ['wallet', 'chat'],
            lastFocusedId: 'wallet',
        });

        render(
            createElement(DockPanel, {
                panelId: 'chat',
                placement: panel,
                label: 'Firefly AI',
                icon: null,
                title: 'Firefly AI',
                onMinimize: vi.fn(),
                children: createElement('input', { 'aria-label': 'Inside' }),
            }),
        );

        fireEvent.pointerDown(screen.getByRole('region', { name: 'Firefly AI' }));
        expect(useDockStore.getState().lastFocusedId).toBe('chat');
    });

    test('offers Close only to a window that handles it', () => {
        const props = {
            panelId: 'dm' as const,
            placement: panel,
            label: 'Firefly Message',
            icon: null,
            title: 'Firefly Message',
            onMinimize: vi.fn(),
            children: null,
        };
        const onClose = vi.fn();
        const { rerender } = render(createElement(DockPanel, { ...props, onClose }));

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onClose).toHaveBeenCalledOnce();

        rerender(createElement(DockPanel, props));
        expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Minimize' })).toBeTruthy();
    });

    test('collapses with non-zero scale and inert attribute when minimized', () => {
        render(createElement(Host, { initial: panel }));
        fireEvent.click(screen.getByRole('button', { name: 'Minimize' }));

        const section = screen.getByRole('region', { hidden: true });
        expect(section.hasAttribute('inert')).toBe(true);
        expect(section.style.opacity).toBe('0');
        expect(section.style.transform).toContain('scale(');
        expect(section.style.transform).not.toContain('scale(0)');
    });

    test('snaps horizontally on open without sliding from stale coordinates and blocks iframe pointer events during drag', () => {
        const rafCallbacks: FrameRequestCallback[] = [];
        const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
            rafCallbacks.push(cb);
            return rafCallbacks.length;
        });

        try {
            const { rerender } = render(
                createElement(DockPanel, {
                    panelId: 'chat',
                    placement: minimized,
                    label: 'Firefly AI',
                    icon: null,
                    title: 'Firefly AI',
                    onMinimize: vi.fn(),
                    children: createElement('iframe', { title: 'Child' }),
                }),
            );

            // Opening at a new coordinate starts with transition: none so the panel does not fly in from x=0.
            rerender(
                createElement(DockPanel, {
                    panelId: 'chat',
                    placement: { type: 'panel', column: 0, left: 820, bottom: 92 },
                    label: 'Firefly AI',
                    icon: null,
                    title: 'Firefly AI',
                    onMinimize: vi.fn(),
                    children: createElement('iframe', { title: 'Child' }),
                }),
            );

            const section = screen.getByRole('region', { name: 'Firefly AI' });
            const wrapper = section.parentElement as HTMLElement;
            expect(wrapper.style.transform).toBe('translateX(820px)');
            expect(wrapper.style.transition).toBe('none');

            // After two animation frames the panel is settled and enables smooth column-shift transitions.
            act(() => {
                while (rafCallbacks.length > 0) {
                    const cb = rafCallbacks.shift()!;
                    cb(0);
                }
            });
            rerender(
                createElement(DockPanel, {
                    panelId: 'chat',
                    placement: { type: 'panel', column: 1, left: 423, bottom: 92 },
                    label: 'Firefly AI',
                    icon: null,
                    title: 'Firefly AI',
                    onMinimize: vi.fn(),
                    children: createElement('iframe', { title: 'Child' }),
                }),
            );
            expect(wrapper.style.transition).toContain('transform');

            // While dragging the Dock, panel content disables pointer events so iframes cannot steal drag events.
            act(() => {
                useDockStore.setState({ isDragging: true });
            });
            rerender(
                createElement(DockPanel, {
                    panelId: 'chat',
                    placement: { type: 'panel', column: 1, left: 423, bottom: 92 },
                    label: 'Firefly AI',
                    icon: null,
                    title: 'Firefly AI',
                    onMinimize: vi.fn(),
                    children: createElement('iframe', { title: 'Child' }),
                }),
            );
            expect(wrapper.style.transition).toBe('none');
            const contentContainer = screen.getByTitle('Child').parentElement as HTMLElement;
            expect(contentContainer.className).toContain('pointer-events-none');
        } finally {
            rafSpy.mockRestore();
        }
    });
});
