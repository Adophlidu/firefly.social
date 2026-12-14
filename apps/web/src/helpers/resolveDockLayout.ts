/**
 * Geometry of the bottom-pinned global Floating Dock capsule and its multi-panel windows
 * (Firefly Wallet, Firefly AI, Group Chat, and active 1:1 DM).
 */
export const DOCK_PANEL_WIDTH = 385;
export const DOCK_PANEL_GAP = 12;

/** Viewports >= 1200px allow up to 2 side-by-side mini-panels; narrower viewports allow 1. */
export const DOCK_WIDE_BREAKPOINT = 1200;

/** Minimum viewport width where Firefly Wallet can attach flush to the right viewport edge. */
export const DOCK_ATTACH_MIN_WIDTH = 1280;
/** Edge inset (`0.5rem`) around an attached right-side wallet pane. */
export const DOCK_ATTACHED_WALLET_OFFSET = 8;
/** Total horizontal space occupied by an attached wallet pane plus its edge margins (`385 + 16`). */
export const DOCK_ATTACHED_WALLET_RESERVED_WIDTH = DOCK_PANEL_WIDTH + DOCK_ATTACHED_WALLET_OFFSET * 2;

const DOCK_MAX_WIDE_PANELS = 2;
const DOCK_MAX_COMPACT_PANELS = 1;

/** Dock capsule vertical clearance above viewport bottom (plus `--mobile-bottom-bar-height`). */
export const DOCK_BOTTOM_OFFSET = 24;
/** Visual height of the Floating Dock capsule. */
export const DOCK_CAPSULE_HEIGHT = 56;
/** Vertical gap between the top of the Dock capsule and the bottom of open mini-panels. */
export const DOCK_PANEL_BOTTOM_GAP = 12;
/** Bottom offset of open mini-panels when the Dock capsule is visible underneath. */
export const DOCK_PANEL_BOTTOM_OFFSET = DOCK_BOTTOM_OFFSET + DOCK_CAPSULE_HEIGHT + DOCK_PANEL_BOTTOM_GAP;

/** Horizontal safe margin from both the left navigation sidebar and the right safe boundary. */
export const DOCK_EDGE_MARGIN = 16;
/** Horizontal pointer displacement beyond this distance switches from click to drag. */
export const DOCK_DRAG_THRESHOLD_PX = 5;

export type DockPanelId = 'wallet' | 'chat' | 'groupChat' | 'dm';
export type DockPanelState = 'closed' | 'minimized' | 'expanded';

export type DockPlacement =
    /** An expanded floating mini-panel positioned above the Dock capsule (`left` and `bottom` in px). */
    | { type: 'panel'; column: number; left: number; bottom: number }
    /** Attached directly to the far-right viewport edge (supported for Firefly Wallet at >= 1280px). */
    | { type: 'attached' }
    /** Mounted and kept alive (iframe preserved) while collapsed back to the Dock capsule. */
    | { type: 'minimized' }
    /** Not shown on screen. */
    | { type: 'hidden' };

export const HIDDEN_DOCK_PLACEMENT: DockPlacement = { type: 'hidden' };

const MINIMIZED_DOCK_PLACEMENT: DockPlacement = { type: 'minimized' };
const ATTACHED_DOCK_PLACEMENT: DockPlacement = { type: 'attached' };

interface DockDragBounds {
    minX: number;
    maxX: number;
}

/** Maximum number of simultaneously expanded mini-panels for this viewport width. */
export function resolveDockMaxPanels(viewportWidth: number): number {
    return viewportWidth >= DOCK_WIDE_BREAKPOINT ? DOCK_MAX_WIDE_PANELS : DOCK_MAX_COMPACT_PANELS;
}

/**
 * Horizontal `[minX, maxX]` range for the Floating Dock capsule's left edge.
 * When a wallet pane is attached on the right (`attachedRightWidth > 0`), the Dock's right
 * boundary automatically shifts left of the attached column so the Dock is never covered.
 */
export function resolveDockDragBounds(
    viewportWidth: number,
    sidebarRight: number,
    dockWidth: number,
    attachedRightWidth = 0,
): DockDragBounds {
    const rightSafeEdge = Math.max(DOCK_EDGE_MARGIN, viewportWidth - attachedRightWidth - DOCK_EDGE_MARGIN);
    const maxX = Math.max(DOCK_EDGE_MARGIN, rightSafeEdge - dockWidth);
    const minX = Math.min(maxX, Math.max(DOCK_EDGE_MARGIN, sidebarRight + DOCK_EDGE_MARGIN));
    return { minX, maxX };
}

interface ResolveDockCapsuleLeftOptions {
    viewportWidth: number;
    sidebarRight: number;
    dockWidth: number;
    dockX: number | null;
    attachedRightWidth?: number;
}

/** Resolved viewport-relative `left` (px) of the Floating Dock capsule. */
export function resolveDockCapsuleLeft({
    viewportWidth,
    sidebarRight,
    dockWidth,
    dockX,
    attachedRightWidth = 0,
}: ResolveDockCapsuleLeftOptions): number {
    const { minX, maxX } = resolveDockDragBounds(viewportWidth, sidebarRight, dockWidth, attachedRightWidth);
    if (dockX === null) return maxX;
    return Math.min(maxX, Math.max(minX, dockX));
}

interface ResolveDockLayoutOptions {
    viewportWidth: number;
    /** Right edge of the left navigation sidebar in viewport coordinates (0 when hidden). */
    sidebarRight: number;
    /** Measured width of the Floating Dock capsule in px. */
    dockWidth: number;
    /** User-dragged left coordinate of the capsule, or `null` for default bottom-right. */
    dockX: number | null;
    /** Panel currently attached to the far-right viewport edge (only `'wallet'` at >= 1280px). */
    attachedPanelId?: DockPanelId | null;
    /** Horizontal width reserved on the right by an attached panel (`401px` when attached, `0` otherwise). */
    attachedRightWidth?: number;
    /** Whether the Dock capsule itself is rendered beneath the panels (false for on-demand-only routes). */
    hasDockCapsule?: boolean;
    /** Currently expanded panels in open order: index 0 sits rightmost, index 1 expands to its left. */
    expandedOrder: DockPanelId[];
    /** All panels currently mounted (expanded or minimized) that need a resolved placement. */
    mountedIds: DockPanelId[];
}

/**
 * Resolves viewport coordinates for each mounted dock panel.
 *
 * Floating expanded panels sit above the Floating Dock capsule, right-aligned to the Dock's
 * current horizontal position and tiling leftward (column 0 rightmost, column 1 left of it),
 * clamped inside `[sidebarRight + 16px, viewportWidth - attachedRightWidth - 16px]`.
 * An attached wallet panel receives `{ type: 'attached' }` and occupies the far-right column
 * independently of `dockX`.
 */
export function resolveDockLayout({
    viewportWidth,
    sidebarRight,
    dockWidth,
    dockX,
    attachedPanelId = null,
    attachedRightWidth = 0,
    hasDockCapsule = true,
    expandedOrder,
    mountedIds,
}: ResolveDockLayoutOptions): Partial<Record<DockPanelId, DockPlacement>> {
    const layout: Partial<Record<DockPanelId, DockPlacement>> = {};
    const maxPanels = resolveDockMaxPanels(viewportWidth);
    const visibleIds = expandedOrder.slice(0, maxPanels);
    const bottom = hasDockCapsule ? DOCK_PANEL_BOTTOM_OFFSET : DOCK_EDGE_MARGIN;

    const floatingIds: DockPanelId[] = [];
    for (const id of visibleIds) {
        if (attachedPanelId && id === attachedPanelId) {
            layout[id] = ATTACHED_DOCK_PLACEMENT;
        } else {
            floatingIds.push(id);
        }
    }

    const floatingCount = floatingIds.length;
    if (floatingCount > 0) {
        const stripWidth = floatingCount * DOCK_PANEL_WIDTH + (floatingCount - 1) * DOCK_PANEL_GAP;
        const safeRight = Math.max(DOCK_EDGE_MARGIN, viewportWidth - attachedRightWidth - DOCK_EDGE_MARGIN);
        const maxStripLeft = Math.max(0, safeRight - stripWidth);
        const minStripLeft = Math.max(
            0,
            Math.min(maxStripLeft, Math.max(DOCK_EDGE_MARGIN, sidebarRight + DOCK_EDGE_MARGIN)),
        );

        const dockRight =
            hasDockCapsule && dockWidth > 0
                ? resolveDockCapsuleLeft({ viewportWidth, sidebarRight, dockWidth, dockX, attachedRightWidth }) +
                  dockWidth
                : safeRight;

        const desiredStripLeft = dockRight - stripWidth;
        const stripLeft = Math.min(maxStripLeft, Math.max(minStripLeft, desiredStripLeft));

        floatingIds.forEach((id, column) => {
            // Column 0 sits at the right end of the strip; column 1 sits immediately to its left.
            const slotFromLeft = floatingCount - 1 - column;
            const left = stripLeft + slotFromLeft * (DOCK_PANEL_WIDTH + DOCK_PANEL_GAP);
            layout[id] = { type: 'panel', column, left, bottom };
        });
    }

    for (const id of mountedIds) {
        if (!layout[id]) layout[id] = MINIMIZED_DOCK_PLACEMENT;
    }

    return layout;
}
