import { describe, expect, test } from 'vitest';

import {
    type DockCompanion,
    type DockPlacement,
    type DockWalletAffordance,
    resolveDockColumnOffset,
    resolveDockColumns,
    resolveDockInset,
    resolveDockLayout,
} from '#/helpers/resolveDockLayout.js';

const dmExpanded: DockCompanion = { id: 'dm', state: 'expanded' };
const dmMinimized: DockCompanion = { id: 'dm', state: 'minimized' };
const chatExpanded: DockCompanion = { id: 'chat', state: 'expanded' };
const chatMinimized: DockCompanion = { id: 'chat', state: 'minimized' };

/** 3 columns (container 1265px, flush), 2 columns (16px inset), 1 column. */
const THREE_COLUMNS = 1920;
const TWO_COLUMNS = 1100;
const ONE_COLUMN = 700;

const panel = (column: number): DockPlacement => ({ type: 'panel', column });
const launcher = (index: number, right: number, bottom: number): DockPlacement => ({
    type: 'launcher',
    index,
    right,
    bottom,
});
const hidden: DockPlacement = { type: 'hidden' };

interface Wallet {
    walletOpen: boolean;
    walletAffordance: DockWalletAffordance;
}
const walletAbsent: Wallet = { walletOpen: false, walletAffordance: 'none' };
const walletPeek: Wallet = { walletOpen: false, walletAffordance: 'peek' };
const walletButton: Wallet = { walletOpen: false, walletAffordance: 'button' };
const walletOpen: Wallet = { walletOpen: true, walletAffordance: 'peek' };

function layout(viewportWidth: number, wallet: Wallet, companions: DockCompanion[]) {
    return resolveDockLayout({ viewportWidth, ...wallet, companions });
}

describe('resolveDockColumns', () => {
    test.each([
        [1920, 3],
        [1280, 3],
        [1265, 3],
        [1220, 3],
        [1180, 2],
        [1100, 2],
        [1024, 2],
        [830, 2],
        [800, 1],
        [700, 1],
        [619, 1],
        [320, 1],
        [0, 1],
    ])('fits %ipx into %i columns', (width, columns) => {
        expect(resolveDockColumns(width)).toBe(columns);
    });
});

describe('column thresholds', () => {
    // n columns need n * 385 + (n - 1) * 12px between the insets (16px each below 1280px).
    test.each([
        [813, 1],
        [814, 2],
        [1210, 2],
        [1211, 3],
        [1279, 3],
        [1280, 3],
    ])('fits %ipx into %i columns', (width, columns) => {
        expect(resolveDockColumns(width)).toBe(columns);
    });

    test('813px shows one window, 814px both side by side', () => {
        const companions = [dmExpanded, chatExpanded];

        expect(resolveDockLayout({ viewportWidth: 813, ...walletPeek, companions })).toEqual({
            dm: panel(0),
            chat: hidden,
        });
        expect(resolveDockLayout({ viewportWidth: 814, ...walletPeek, companions })).toEqual({
            dm: panel(0),
            chat: panel(1),
        });
    });

    test('beside an open wallet, 1210px leaves one panel and a launcher, 1211px two panels', () => {
        const companions = [dmExpanded, chatExpanded];

        expect(resolveDockLayout({ viewportWidth: 1210, ...walletOpen, companions })).toEqual({
            dm: panel(1),
            chat: launcher(0, 794, 16),
        });
        expect(resolveDockLayout({ viewportWidth: 1211, ...walletOpen, companions })).toEqual({
            dm: panel(1),
            chat: panel(2),
        });
    });

    test('1279px and 1280px keep three columns while the inset drops to 0', () => {
        const companions = [dmExpanded, chatExpanded];

        for (const viewportWidth of [1279, 1280]) {
            expect(resolveDockLayout({ viewportWidth, ...walletOpen, companions })).toEqual({
                dm: panel(1),
                chat: panel(2),
            });
        }
        expect(resolveDockInset(1279)).toBe(16);
        expect(resolveDockInset(1280)).toBe(0);
    });
});

describe('resolveDockInset', () => {
    test("matches the wallet drawer: 16px below Tailwind's lg (1280px), flush from lg up", () => {
        expect(resolveDockInset(1279)).toBe(16);
        expect(resolveDockInset(1280)).toBe(0);
    });
});

describe('resolveDockColumnOffset', () => {
    test('steps one panel plus the gap per column', () => {
        expect(resolveDockColumnOffset(0)).toBe(0);
        expect(resolveDockColumnOffset(1)).toBe(397);
        expect(resolveDockColumnOffset(2)).toBe(794);
    });
});

describe('resolveDockLayout', () => {
    test('places nothing when no companion is open', () => {
        expect(layout(THREE_COLUMNS, walletOpen, [])).toEqual({});
    });

    describe('expanded companions hug the right edge', () => {
        test.each([
            ['absent', walletAbsent],
            ['closed with a peek bar', walletPeek],
            ['closed with a button', walletButton],
        ])('start at column 0 when the wallet is %s', (_name, wallet) => {
            expect(layout(THREE_COLUMNS, wallet, [dmExpanded, chatExpanded])).toEqual({
                dm: panel(0),
                chat: panel(1),
            });
        });

        test('slide one column left while the wallet is open', () => {
            expect(layout(THREE_COLUMNS, walletOpen, [dmExpanded, chatExpanded])).toEqual({
                dm: panel(1),
                chat: panel(2),
            });
        });

        test('keep the dock order, whichever companion it names first', () => {
            expect(layout(THREE_COLUMNS, walletAbsent, [chatExpanded, dmExpanded])).toEqual({
                chat: panel(0),
                dm: panel(1),
            });
        });

        test('close the gap a minimized companion leaves', () => {
            expect(layout(THREE_COLUMNS, walletOpen, [dmMinimized, chatExpanded])).toMatchObject({
                chat: panel(1),
            });
        });
    });

    describe('launchers', () => {
        test('stack above the closed wallet button in column 0, bottom-most first in dock order', () => {
            expect(layout(THREE_COLUMNS, walletButton, [dmMinimized, chatMinimized])).toEqual({
                dm: launcher(0, 0, 76),
                chat: launcher(1, 0, 136),
            });
        });

        test('stack above the closed wallet peek bar in column 0', () => {
            expect(layout(THREE_COLUMNS, walletPeek, [chatMinimized])).toEqual({ chat: launcher(0, 0, 68) });
        });

        test('sit 16px off the bottom in column 0 without a wallet', () => {
            expect(layout(TWO_COLUMNS, walletAbsent, [dmMinimized, chatMinimized])).toEqual({
                dm: launcher(0, 0, 16),
                chat: launcher(1, 0, 76),
            });
        });

        test('sit at the first free column, left of the open wallet', () => {
            expect(layout(THREE_COLUMNS, walletOpen, [dmMinimized])).toEqual({ dm: launcher(0, 397, 16) });
        });

        test('sit at the first free column, left of the expanded panels', () => {
            expect(layout(THREE_COLUMNS, walletPeek, [dmExpanded, chatMinimized])).toEqual({
                dm: panel(0),
                chat: launcher(0, 397, 16),
            });
            expect(layout(THREE_COLUMNS, walletOpen, [dmExpanded, chatMinimized])).toEqual({
                dm: panel(1),
                chat: launcher(0, 794, 16),
            });
            expect(layout(TWO_COLUMNS, walletOpen, [chatMinimized, dmExpanded])).toEqual({
                dm: panel(1),
                chat: launcher(0, 794, 16),
            });
        });

        test('stand in for an expanded companion without a free column', () => {
            expect(layout(TWO_COLUMNS, walletOpen, [dmExpanded, chatExpanded])).toEqual({
                dm: panel(1),
                chat: launcher(0, 794, 16),
            });
        });

        test('are hidden when 48px no longer fit left of the used columns', () => {
            // 830px: two columns in a 798px container; wallet + panel use 782px of it.
            expect(layout(830, walletOpen, [dmExpanded, chatMinimized])).toEqual({
                dm: panel(1),
                chat: hidden,
            });
            expect(layout(830, walletOpen, [dmExpanded, chatExpanded])).toEqual({
                dm: panel(1),
                chat: hidden,
            });
            // Room again once only the wallet is in the way.
            expect(layout(830, walletOpen, [dmMinimized, chatMinimized])).toEqual({
                dm: launcher(0, 397, 16),
                chat: launcher(1, 397, 76),
            });
        });
    });

    describe('single column', () => {
        test('hides every companion while the wallet is open', () => {
            expect(layout(ONE_COLUMN, walletOpen, [dmExpanded, chatMinimized])).toEqual({ dm: hidden, chat: hidden });
        });

        test('shows the first expanded companion in column 0 and hides the rest', () => {
            expect(layout(ONE_COLUMN, walletButton, [chatExpanded, dmExpanded])).toEqual({
                chat: panel(0),
                dm: hidden,
            });
            expect(layout(ONE_COLUMN, walletButton, [chatMinimized, dmExpanded])).toEqual({
                chat: hidden,
                dm: panel(0),
            });
        });

        test('stacks launchers above the closed wallet when nothing is expanded', () => {
            expect(layout(ONE_COLUMN, walletButton, [dmMinimized, chatMinimized])).toEqual({
                dm: launcher(0, 0, 76),
                chat: launcher(1, 0, 136),
            });
            expect(layout(ONE_COLUMN, walletAbsent, [chatMinimized])).toEqual({ chat: launcher(0, 0, 16) });
        });
    });

    describe('idle launchers (the persistent Firefly AI launcher)', () => {
        function withIdle(viewportWidth: number, wallet: Wallet, companions: DockCompanion[]) {
            return resolveDockLayout({ viewportWidth, ...wallet, companions, idleLaunchers: ['chat'] });
        }

        test('stand alone above the closed wallet when nothing is open', () => {
            expect(withIdle(THREE_COLUMNS, walletPeek, [])).toEqual({ chat: launcher(0, 0, 68) });
            expect(withIdle(THREE_COLUMNS, walletButton, [])).toEqual({ chat: launcher(0, 0, 76) });
            expect(withIdle(ONE_COLUMN, walletAbsent, [])).toEqual({ chat: launcher(0, 0, 16) });
        });

        test('go on top of the open companions launchers', () => {
            expect(withIdle(THREE_COLUMNS, walletButton, [dmMinimized])).toEqual({
                dm: launcher(0, 0, 76),
                chat: launcher(1, 0, 136),
            });
        });

        test('sit at the first free column, left of the open wallet and expanded panels', () => {
            expect(withIdle(THREE_COLUMNS, walletOpen, [])).toEqual({ chat: launcher(0, 397, 16) });
            expect(withIdle(THREE_COLUMNS, walletOpen, [dmExpanded])).toEqual({
                dm: panel(1),
                chat: launcher(0, 794, 16),
            });
        });

        test('are hidden when there is no room, like any launcher', () => {
            expect(withIdle(830, walletOpen, [dmExpanded])).toEqual({ dm: panel(1), chat: hidden });
            expect(withIdle(ONE_COLUMN, walletButton, [dmExpanded])).toEqual({ dm: panel(0), chat: hidden });
        });

        test('are hidden under an open single-column wallet', () => {
            expect(withIdle(ONE_COLUMN, walletOpen, [])).toEqual({ chat: hidden });
            expect(withIdle(ONE_COLUMN, walletOpen, [dmMinimized])).toEqual({ dm: hidden, chat: hidden });
        });

        test('give way to the same companion once it is open', () => {
            expect(withIdle(THREE_COLUMNS, walletPeek, [chatExpanded])).toEqual({ chat: panel(0) });
            expect(withIdle(THREE_COLUMNS, walletPeek, [chatMinimized, dmMinimized])).toEqual({
                chat: launcher(0, 0, 68),
                dm: launcher(1, 0, 128),
            });
        });
    });
});
