import { describe, expect, it } from 'vitest';

import { findNewListItems } from '#/findNewListItems.js';

interface Item {
    id: string;
    ts?: number;
}

const getKey = (item: Item) => item.id;
const getTimestamp = (item: Item) => item.ts;

describe('findNewListItems', () => {
    it('returns head items missing from the current list, in head order', () => {
        const head = [{ id: 'c' }, { id: 'b' }, { id: 'a' }];
        const current = [{ id: 'a' }, { id: 'z' }];
        expect(findNewListItems(head, current, { getKey })).toEqual([{ id: 'c' }, { id: 'b' }]);
    });

    it('returns nothing while the current list is empty', () => {
        expect(findNewListItems([{ id: 'a' }], [], { getKey })).toEqual([]);
    });

    it('dedupes repeated keys in the head', () => {
        const head = [{ id: 'b' }, { id: 'b' }];
        expect(findNewListItems(head, [{ id: 'a' }], { getKey })).toEqual([{ id: 'b' }]);
    });

    it('ignores reshuffled older items when timestamps are given', () => {
        const head = [
            { id: 'new', ts: 30 },
            { id: 'old-unseen', ts: 5 },
        ];
        const current = [
            { id: 'a', ts: 20 },
            { id: 'b', ts: 10 },
        ];
        expect(findNewListItems(head, current, { getKey, getTimestamp })).toEqual([{ id: 'new', ts: 30 }]);
    });

    it('drops head items without a timestamp when timestamps are required', () => {
        const head = [{ id: 'x' }];
        expect(findNewListItems(head, [{ id: 'a', ts: 1 }], { getKey, getTimestamp })).toEqual([]);
    });

    it('reports nothing once the list has refreshed to include the head', () => {
        const head = [
            { id: 'new', ts: 30 },
            { id: 'a', ts: 20 },
        ];
        const refreshed = [
            { id: 'new', ts: 30 },
            { id: 'a', ts: 20 },
            { id: 'b', ts: 10 },
        ];
        expect(findNewListItems(head, refreshed, { getKey, getTimestamp })).toEqual([]);
    });

    it('still reports head items after older pages are appended', () => {
        const head = [
            { id: 'new', ts: 30 },
            { id: 'a', ts: 20 },
        ];
        const withNextPage = [
            { id: 'a', ts: 20 },
            { id: 'b', ts: 10 },
            { id: 'c', ts: 5 },
        ];
        expect(findNewListItems(head, withNextPage, { getKey, getTimestamp })).toEqual([{ id: 'new', ts: 30 }]);
    });
});
