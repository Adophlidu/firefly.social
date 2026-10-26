import { describe, expect, it, vi } from 'vitest';

import {
    createEntityHoverSession,
    ENTITY_HOVER_HIDE_DELAY,
    ENTITY_HOVER_SHOW_DELAY,
    ENTITY_HOVER_WARM_MS,
    entityHoverDelays,
} from '#/entityHover.js';

describe('entityHoverDelays', () => {
    it('waits before the first card and stays open long enough to reach it', () => {
        expect(entityHoverDelays(false)).toEqual([ENTITY_HOVER_SHOW_DELAY, ENTITY_HOVER_HIDE_DELAY]);
    });

    it('shows the next card immediately once one is warm', () => {
        expect(entityHoverDelays(true)).toEqual([0, ENTITY_HOVER_HIDE_DELAY]);
    });
});

describe('createEntityHoverSession', () => {
    it('closes the previous card and stays warm briefly after the last one hides', () => {
        const session = createEntityHoverSession();
        const first = { hide: vi.fn() };
        const second = { hide: vi.fn() };

        expect(session.isWarm(0)).toBe(false);

        session.show(first);
        expect(session.isWarm(0)).toBe(true);

        session.show(second);
        expect(first.hide).toHaveBeenCalledOnce();
        expect(second.hide).not.toHaveBeenCalled();

        session.hide(first, 1_000);
        expect(session.isWarm(1_000)).toBe(true);

        session.hide(second, 1_000);
        expect(session.isWarm(1_000 + ENTITY_HOVER_WARM_MS - 1)).toBe(true);
        expect(session.isWarm(1_000 + ENTITY_HOVER_WARM_MS)).toBe(false);
    });

    it('keeps the parent card open when a card nested inside it shows', () => {
        const session = createEntityHoverSession();
        const badge = {} as Node;
        const parent = { hide: vi.fn(), popper: { contains: (node: Node | null) => node === badge } };
        const nested = { hide: vi.fn(), reference: badge };

        session.show(parent);
        session.show(nested);
        expect(parent.hide).not.toHaveBeenCalled();

        session.show({ hide: vi.fn(), reference: {} as Node });
        expect(parent.hide).toHaveBeenCalledOnce();
        expect(nested.hide).toHaveBeenCalledOnce();
    });

    it('ignores a hide for a card that was never shown', () => {
        const session = createEntityHoverSession();
        session.hide({ hide: vi.fn() }, 0);
        expect(session.isWarm(0)).toBe(false);
    });
});
