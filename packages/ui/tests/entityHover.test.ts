import { describe, expect, it, vi } from 'vitest';

import {
    createEntityHoverSession,
    createPointerIntent,
    ENTITY_HOVER_HIDE_DELAY,
    ENTITY_HOVER_SHOW_DELAY,
    ENTITY_HOVER_WARM_MS,
    entityHoverDelays,
    wheelScrollsInside,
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

describe('wheelScrollsInside', () => {
    interface FakeNode {
        parentElement: FakeNode | null;
        scrollTop: number;
        scrollHeight: number;
        clientHeight: number;
        overflowY: string;
    }
    const node = (parentElement: FakeNode | null, rest: Partial<FakeNode> = {}): FakeNode => ({
        parentElement,
        scrollTop: 0,
        scrollHeight: 100,
        clientHeight: 100,
        overflowY: 'visible',
        ...rest,
    });
    const overflow = (n: FakeNode) => n.overflowY;

    it('reports nothing to scroll when no element inside the card overflows', () => {
        const card = node(null);
        const target = node(node(card));
        expect(wheelScrollsInside(target, card, 10, overflow)).toBe(false);
    });

    it('keeps the wheel inside a scrollable list that still has room', () => {
        const card = node(null);
        const list = node(card, { scrollHeight: 300, overflowY: 'auto' });
        const target = node(list);
        expect(wheelScrollsInside(target, card, 10, overflow)).toBe(true);
        expect(wheelScrollsInside(target, card, -10, overflow)).toBe(false);
        list.scrollTop = 200;
        expect(wheelScrollsInside(target, card, 10, overflow)).toBe(false);
        expect(wheelScrollsInside(target, card, -10, overflow)).toBe(true);
    });

    it('ignores overflowing elements that clip instead of scroll', () => {
        const card = node(null);
        const clipped = node(card, { scrollHeight: 300, overflowY: 'hidden' });
        expect(wheelScrollsInside(clipped, card, 10, overflow)).toBe(false);
    });

    it('does not look past the card', () => {
        const page = node(null, { scrollHeight: 3000, overflowY: 'auto' });
        const card = node(page);
        expect(wheelScrollsInside(card, card, 10, overflow)).toBe(false);
    });
});

describe('createPointerIntent', () => {
    it('ignores a trigger that appeared under a still pointer', () => {
        const intent = createPointerIntent();
        intent.move(100, 3, 0);
        expect(intent.movedSince(200)).toBe(false);
    });

    it('does not count replayed moves without movement', () => {
        const intent = createPointerIntent();
        intent.move(300, 0, 0);
        expect(intent.movedSince(200)).toBe(false);
    });

    it('counts a real move after the trigger mounted', () => {
        const intent = createPointerIntent();
        intent.move(300, 0, -2);
        expect(intent.movedSince(200)).toBe(true);
    });
});
