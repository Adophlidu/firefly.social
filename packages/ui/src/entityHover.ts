/**
 * Timings for profile and channel hover cards.
 *
 * Every card waits before opening so a cursor crossing a name does not flash one.
 * The hide delay is long enough to cross the gap onto the card.
 */
export const ENTITY_HOVER_SHOW_DELAY = 400;
export const ENTITY_HOVER_HIDE_DELAY = 300;
export const ENTITY_HOVER_DELAYS: [number, number] = [ENTITY_HOVER_SHOW_DELAY, ENTITY_HOVER_HIDE_DELAY];

export interface EntityHoverInstance {
    hide: () => void;
    /** The open card's surface; a card whose trigger sits inside it is nested and keeps it open. */
    popper?: { contains(node: Node | null): boolean };
    reference?: Node;
}

export function createEntityHoverSession() {
    const open = new Set<EntityHoverInstance>();

    return {
        show(instance: EntityHoverInstance): void {
            for (const other of [...open]) {
                if (other === instance) continue;
                if (instance.reference && other.popper?.contains(instance.reference)) continue;
                other.hide();
            }

            open.add(instance);
        },
        hide(instance: EntityHoverInstance): void {
            open.delete(instance);
        },
    };
}

export const entityHoverSession = createEntityHoverSession();

/**
 * When the pointer last really moved. Chrome replays mouseenter when a page switch puts a new
 * trigger under a still cursor; those replays carry no movement, so they never count as intent.
 */
export function createPointerIntent() {
    let lastMoveAt = Number.NEGATIVE_INFINITY;

    return {
        move(now: number, movementX: number, movementY: number): void {
            if (movementX || movementY) lastMoveAt = now;
        },
        /** Whether the pointer moved after `since`, i.e. the user hovered the trigger on purpose. */
        movedSince(since: number): boolean {
            return lastMoveAt > since;
        },
    };
}

export const pointerIntent = createPointerIntent();

interface ScrollNode {
    parentElement: ScrollNode | null;
    scrollTop: number;
    scrollHeight: number;
    clientHeight: number;
}

/** Whether a wheel over `target` would scroll something inside `boundary` (the card) rather than the page. */
export function wheelScrollsInside<T extends ScrollNode>(
    target: T | null,
    boundary: T,
    deltaY: number,
    getOverflowY: (node: T) => string,
): boolean {
    if (!deltaY) return false;
    for (let node: T | null = target; node && node !== boundary; node = node.parentElement as T | null) {
        if (node.scrollHeight <= node.clientHeight) continue;
        const overflowY = getOverflowY(node);
        if (overflowY !== 'auto' && overflowY !== 'scroll') continue;
        const canScroll = deltaY > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 0;
        if (canScroll) return true;
    }
    return false;
}
