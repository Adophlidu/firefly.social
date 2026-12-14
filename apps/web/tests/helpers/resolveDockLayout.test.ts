import { describe, expect, test } from 'vitest';

import {
    DOCK_ATTACHED_WALLET_RESERVED_WIDTH,
    DOCK_BOTTOM_OFFSET,
    DOCK_CAPSULE_HEIGHT,
    DOCK_EDGE_MARGIN,
    DOCK_PANEL_BOTTOM_GAP,
    DOCK_PANEL_BOTTOM_OFFSET,
    DOCK_PANEL_GAP,
    DOCK_PANEL_WIDTH,
    DOCK_WIDE_BREAKPOINT,
    resolveDockCapsuleLeft,
    resolveDockDragBounds,
    resolveDockLayout,
    resolveDockMaxPanels,
} from '#/helpers/resolveDockLayout.js';

describe('resolveDockMaxPanels', () => {
    test.each([
        [1920, 2],
        [1440, 2],
        [1280, 2],
        [1200, 2],
        [1199, 1],
        [1024, 1],
        [814, 1],
        [619, 1],
        [320, 1],
        [0, 1],
    ])('allows %ipx viewport to expand at most %i panel(s)', (width, expected) => {
        expect(resolveDockMaxPanels(width)).toBe(expected);
    });

    test('uses 1200px as the wide/compact threshold', () => {
        expect(DOCK_WIDE_BREAKPOINT).toBe(1200);
        expect(resolveDockMaxPanels(DOCK_WIDE_BREAKPOINT - 1)).toBe(1);
        expect(resolveDockMaxPanels(DOCK_WIDE_BREAKPOINT)).toBe(2);
    });
});

describe('resolveDockDragBounds & resolveDockCapsuleLeft', () => {
    test('reserves 16px safe margin from both the left sidebar right edge and the viewport right edge', () => {
        expect(resolveDockDragBounds(1440, 289, 160)).toEqual({
            minX: 289 + DOCK_EDGE_MARGIN,
            maxX: 1440 - DOCK_EDGE_MARGIN - 160,
        });
    });

    test('uses 16px left margin when there is no sidebar', () => {
        expect(resolveDockDragBounds(1280, 0, 160)).toEqual({
            minX: DOCK_EDGE_MARGIN,
            maxX: 1280 - DOCK_EDGE_MARGIN - 160,
        });
    });

    test('defaults to bottom-right initial position when dockX is null', () => {
        expect(
            resolveDockCapsuleLeft({
                viewportWidth: 1440,
                sidebarRight: 289,
                dockWidth: 160,
                dockX: null,
            }),
        ).toBe(1440 - DOCK_EDGE_MARGIN - 160);
    });

    test('keeps dragged X inside bounds and clamps overflow after resize or sidebar change', () => {
        expect(
            resolveDockCapsuleLeft({
                viewportWidth: 1440,
                sidebarRight: 289,
                dockWidth: 160,
                dockX: 600,
            }),
        ).toBe(600);

        // Dragged left past sidebar safe margin -> clamps to sidebarRight + 16
        expect(
            resolveDockCapsuleLeft({
                viewportWidth: 1440,
                sidebarRight: 289,
                dockWidth: 160,
                dockX: 100,
            }),
        ).toBe(305);

        // Dragged past right edge -> clamps to viewportWidth - 16 - dockWidth
        expect(
            resolveDockCapsuleLeft({
                viewportWidth: 1440,
                sidebarRight: 289,
                dockWidth: 160,
                dockX: 1400,
            }),
        ).toBe(1264);
    });

    test('clamps gracefully when the viewport is narrower than sidebar + dock', () => {
        expect(resolveDockDragBounds(360, 280, 160)).toEqual({
            minX: 184,
            maxX: 184,
        });
    });
});

describe('resolveDockLayout', () => {
    test('positions open panels above the bottom-pinned dock capsule', () => {
        expect(DOCK_PANEL_BOTTOM_OFFSET).toBe(DOCK_BOTTOM_OFFSET + DOCK_CAPSULE_HEIGHT + DOCK_PANEL_BOTTOM_GAP);

        const layout = resolveDockLayout({
            viewportWidth: 1440,
            sidebarRight: 376,
            dockWidth: 160,
            dockX: null,
            expandedOrder: ['wallet'],
            mountedIds: ['wallet', 'chat'],
        });

        // Default capsule right edge = 1440 - 16 = 1424; panel width = 385 -> left = 1039.
        expect(layout.wallet).toEqual({
            type: 'panel',
            column: 0,
            left: 1440 - DOCK_EDGE_MARGIN - DOCK_PANEL_WIDTH,
            bottom: DOCK_PANEL_BOTTOM_OFFSET,
        });
        expect(layout.chat).toEqual({ type: 'minimized' });
    });

    test('tiles up to 2 panels leftward in wide mode (>= 1200px) without shifting column 0', () => {
        const layout = resolveDockLayout({
            viewportWidth: 1440,
            sidebarRight: 376,
            dockWidth: 160,
            dockX: null,
            expandedOrder: ['wallet', 'chat'],
            mountedIds: ['wallet', 'chat'],
        });

        const col0Left = 1440 - DOCK_EDGE_MARGIN - DOCK_PANEL_WIDTH;
        const col1Left = col0Left - DOCK_PANEL_WIDTH - DOCK_PANEL_GAP;

        expect(layout.wallet).toEqual({
            type: 'panel',
            column: 0,
            left: col0Left,
            bottom: DOCK_PANEL_BOTTOM_OFFSET,
        });
        expect(layout.chat).toEqual({
            type: 'panel',
            column: 1,
            left: col1Left,
            bottom: DOCK_PANEL_BOTTOM_OFFSET,
        });
    });

    test('limits expanded panels to 1 in compact mode (< 1200px)', () => {
        const layout = resolveDockLayout({
            viewportWidth: 1199,
            sidebarRight: 235,
            dockWidth: 160,
            dockX: null,
            expandedOrder: ['wallet', 'chat'],
            mountedIds: ['wallet', 'chat'],
        });

        expect(layout.wallet).toEqual({
            type: 'panel',
            column: 0,
            left: 1199 - DOCK_EDGE_MARGIN - DOCK_PANEL_WIDTH,
            bottom: DOCK_PANEL_BOTTOM_OFFSET,
        });
        expect(layout.chat).toEqual({ type: 'minimized' });
    });

    test('anchors open panels above a horizontally dragged dock and clamps within sidebar safe bounds', () => {
        // Dock dragged to x = 700 (dockRight = 860): 1 panel aligns right edge to 860 -> left = 475.
        const single = resolveDockLayout({
            viewportWidth: 1440,
            sidebarRight: 376,
            dockWidth: 160,
            dockX: 700,
            expandedOrder: ['wallet'],
            mountedIds: ['wallet'],
        });
        expect(single.wallet).toEqual({
            type: 'panel',
            column: 0,
            left: 860 - DOCK_PANEL_WIDTH,
            bottom: DOCK_PANEL_BOTTOM_OFFSET,
        });

        // With 2 panels (stripWidth = 782), 860 - 782 = 78 < sidebarRight + 16 (392), so strip clamps to 392.
        const dual = resolveDockLayout({
            viewportWidth: 1440,
            sidebarRight: 376,
            dockWidth: 160,
            dockX: 700,
            expandedOrder: ['wallet', 'chat'],
            mountedIds: ['wallet', 'chat'],
        });
        expect(dual.chat).toEqual({
            type: 'panel',
            column: 1,
            left: 376 + DOCK_EDGE_MARGIN,
            bottom: DOCK_PANEL_BOTTOM_OFFSET,
        });
        expect(dual.wallet).toEqual({
            type: 'panel',
            column: 0,
            left: 376 + DOCK_EDGE_MARGIN + DOCK_PANEL_WIDTH + DOCK_PANEL_GAP,
            bottom: DOCK_PANEL_BOTTOM_OFFSET,
        });
    });

    test('uses 16px bottom margin when no dock capsule is visible (on-demand wallet on /chat)', () => {
        const layout = resolveDockLayout({
            viewportWidth: 1440,
            sidebarRight: 289,
            dockWidth: 0,
            dockX: null,
            hasDockCapsule: false,
            expandedOrder: ['wallet'],
            mountedIds: ['wallet'],
        });

        expect(layout.wallet).toEqual({
            type: 'panel',
            column: 0,
            left: 1440 - DOCK_EDGE_MARGIN - DOCK_PANEL_WIDTH,
            bottom: DOCK_EDGE_MARGIN,
        });
    });

    test('shifts Dock bounds and floating companion left of an attached right-edge wallet pane', () => {
        const bounds = resolveDockDragBounds(1440, 101, 160, DOCK_ATTACHED_WALLET_RESERVED_WIDTH);
        expect(bounds).toEqual({
            minX: 101 + DOCK_EDGE_MARGIN,
            maxX: 1440 - DOCK_ATTACHED_WALLET_RESERVED_WIDTH - DOCK_EDGE_MARGIN - 160,
        });

        const layout = resolveDockLayout({
            viewportWidth: 1440,
            sidebarRight: 101,
            dockWidth: 160,
            dockX: null,
            attachedPanelId: 'wallet',
            attachedRightWidth: DOCK_ATTACHED_WALLET_RESERVED_WIDTH,
            expandedOrder: ['wallet', 'chat'],
            mountedIds: ['wallet', 'chat'],
        });

        expect(layout.wallet).toEqual({ type: 'attached' });
        expect(layout.chat).toEqual({
            type: 'panel',
            column: 0,
            left: 1440 - DOCK_ATTACHED_WALLET_RESERVED_WIDTH - DOCK_EDGE_MARGIN - DOCK_PANEL_WIDTH,
            bottom: DOCK_PANEL_BOTTOM_OFFSET,
        });
    });
});
