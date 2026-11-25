/**
 * Geometry of the bottom-right dock shared by the Firefly Wallet drawer and the companion windows
 * (DM, mini chat). All of them use the wallet's container: centered, at most 1265px wide, inset
 * 16px from its right edge below `lg` (1280px, the web app's Tailwind breakpoint).
 */
export const DOCK_PANEL_WIDTH = 385;

const DOCK_PANEL_GAP = 12;
const DOCK_CONTAINER_MAX_WIDTH = 1265;

export const DOCK_LG_BREAKPOINT = 1280;

const DOCK_SMALL_INSET = 16;

/** Launchers copy the wallet's floating button: 48px, 16px off the bottom edge, 12px apart. */
export const DOCK_LAUNCHER_SIZE = 48;

const DOCK_LAUNCHER_GAP = 12;
const DOCK_LAUNCHER_BOTTOM = 16;
/** Height of the closed wallet's peek bar (`lg`+, except on FAB-only pages). */
const DOCK_WALLET_PEEK_HEIGHT = 56;

export type DockCompanionId = 'dm' | 'chat';
export type DockCompanionState = 'closed' | 'minimized' | 'expanded';

export interface DockCompanion {
    id: DockCompanionId;
    state: Exclude<DockCompanionState, 'closed'>;
}

/**
 * What the closed wallet leaves in the bottom-right corner: its 48px floating button, its 56px
 * peek bar, or nothing (no wallet on this page, or it only opens on demand).
 */
export type DockWalletAffordance = 'button' | 'peek' | 'none';

export type DockPlacement =
    /** An expanded window in a column counted from the right edge. */
    | { type: 'panel'; column: number }
    /**
     * A round launcher button: minimized, or expanded without a free column. `index` counts up
     * from the bottom of the stack; `right` (from the container's inset edge) and `bottom` are px.
     */
    | { type: 'launcher'; index: number; right: number; bottom: number }
    /** Mounted but not shown at all: under an open single-column wallet, or no room for the stack. */
    | { type: 'hidden' };

export type DockLauncherPlacement = Extract<DockPlacement, { type: 'launcher' }>;

/** Same spot in the launcher stack; placements are recomputed objects, so compare by value. */
export function isSameLauncherPlacement(a: DockLauncherPlacement, b: DockLauncherPlacement | null) {
    return !!b && a.index === b.index && a.right === b.right && a.bottom === b.bottom;
}

export type DockPanelPlacement = Extract<DockPlacement, { type: 'panel' }>;

export const HIDDEN_DOCK_PLACEMENT: DockPlacement = { type: 'hidden' };

/** Right-edge inset of the dock container at this viewport width. */
export function resolveDockInset(viewportWidth: number) {
    return viewportWidth >= DOCK_LG_BREAKPOINT ? 0 : DOCK_SMALL_INSET;
}

/** Width of the dock container between its insets. */
function resolveDockUsableWidth(viewportWidth: number) {
    return Math.min(viewportWidth, DOCK_CONTAINER_MAX_WIDTH) - resolveDockInset(viewportWidth) * 2;
}

/** How many 385px columns fit side by side at this viewport width; never fewer than 1. */
export function resolveDockColumns(viewportWidth: number) {
    const usable = resolveDockUsableWidth(viewportWidth);
    return Math.max(1, Math.floor((usable + DOCK_PANEL_GAP) / (DOCK_PANEL_WIDTH + DOCK_PANEL_GAP)));
}

/** Pixel offset of a column from the inset edge. */
export function resolveDockColumnOffset(column: number) {
    return column * (DOCK_PANEL_WIDTH + DOCK_PANEL_GAP);
}

/** Bottom of the launcher stack when it sits in column 0, above whatever the closed wallet shows there. */
function resolveStackBottom(walletAffordance: DockWalletAffordance) {
    switch (walletAffordance) {
        case 'button':
            return DOCK_LAUNCHER_BOTTOM + DOCK_LAUNCHER_SIZE + DOCK_LAUNCHER_GAP;
        case 'peek':
            return DOCK_WALLET_PEEK_HEIGHT + DOCK_LAUNCHER_GAP;
        case 'none':
            return DOCK_LAUNCHER_BOTTOM;
    }
}

interface ResolveDockLayoutOptions {
    viewportWidth: number;
    /** The wallet drawer is on this page and open. */
    walletOpen: boolean;
    /** What the closed wallet shows in column 0; ignored while it is open. */
    walletAffordance: DockWalletAffordance;
    /** Open companions in column order, nearest the right edge first (the dock store's `order`). */
    companions: DockCompanion[];
    /**
     * Closed companions that still keep a launcher in the stack (the persistent Firefly AI
     * launcher), placed after the open companions' launchers. An id that is also open is ignored.
     */
    idleLaunchers?: DockCompanionId[];
}

/**
 * Where each open companion goes. Windows hug the bottom-right corner: the wallet takes column 0
 * only while it is open, and expanded companions fill the next columns leftwards in the given
 * order. A minimized companion, or an expanded one without a free column, becomes a launcher in a
 * vertical stack at the right edge of the first free column; the stack is dropped (hidden) when
 * not even 48px are left there.
 *
 * With a single column an open wallet covers the corner, so every companion is hidden; with it
 * closed, the first expanded companion takes column 0 and the others are hidden too, since the
 * panel leaves no column for their launchers. Launchers show only when nothing is expanded.
 *
 * An idle launcher (a closed companion's persistent launcher) follows the same rules as a
 * minimized one; it only goes on top of the stack.
 */
export function resolveDockLayout({
    viewportWidth,
    walletOpen,
    walletAffordance,
    companions,
    idleLaunchers = [],
}: ResolveDockLayoutOptions): Partial<Record<DockCompanionId, DockPlacement>> {
    const layout: Partial<Record<DockCompanionId, DockPlacement>> = {};
    const columns = resolveDockColumns(viewportWidth);

    const idle = idleLaunchers.filter((id) => !companions.some((companion) => companion.id === id));

    if (columns <= 1 && walletOpen) {
        for (const id of [...companions.map((companion) => companion.id), ...idle]) layout[id] = HIDDEN_DOCK_PLACEMENT;

        return layout;
    }

    let usedColumns = walletOpen ? 1 : 0;
    const launchers: DockCompanionId[] = [];
    for (const companion of companions) {
        if (companion.state === 'expanded' && usedColumns < columns) {
            layout[companion.id] = { type: 'panel', column: usedColumns };
            usedColumns += 1;
        } else {
            launchers.push(companion.id);
        }
    }

    // Idle launchers go on top of the open companions' launchers.
    launchers.push(...idle);

    const right = resolveDockColumnOffset(usedColumns);
    const hasRoom =
        usedColumns === 0 || (columns > 1 && right + DOCK_LAUNCHER_SIZE <= resolveDockUsableWidth(viewportWidth));
    // Column 0 is free only while the wallet is closed, so its closed affordance is what sits below.
    const bottom = usedColumns === 0 ? resolveStackBottom(walletAffordance) : DOCK_LAUNCHER_BOTTOM;

    launchers.forEach((id, index) => {
        layout[id] = hasRoom
            ? { type: 'launcher', index, right, bottom: bottom + index * (DOCK_LAUNCHER_SIZE + DOCK_LAUNCHER_GAP) }
            : HIDDEN_DOCK_PLACEMENT;
    });
    return layout;
}
