import { describe, expect, it } from 'vitest';

import { resolveListPlaceholder } from '#/listPlaceholder.js';

const settled = { itemCount: 0, isFetching: false, isError: false, hasNextPage: false, canLoadMore: true };

describe('resolveListPlaceholder', () => {
    it('renders the list once there is an item', () => {
        expect(resolveListPlaceholder({ ...settled, itemCount: 1 })).toBe('list');
        expect(resolveListPlaceholder({ ...settled, itemCount: 3, isFetching: true, hasNextPage: true })).toBe('list');
    });

    it('keeps loading while an empty list is still fetching', () => {
        expect(resolveListPlaceholder({ ...settled, isFetching: true })).toBe('loading');
        expect(resolveListPlaceholder({ ...settled, isFetching: true, hasNextPage: true })).toBe('loading');
    });

    it('shows the error before anything else once the fetch settles', () => {
        expect(resolveListPlaceholder({ ...settled, isError: true, hasNextPage: true })).toBe('error');
    });

    it('offers to load more while an empty list still has a next page', () => {
        expect(resolveListPlaceholder({ ...settled, hasNextPage: true })).toBe('load-more');
    });

    it('shows the empty state only when there is no next page', () => {
        expect(resolveListPlaceholder(settled)).toBe('empty');
    });

    it('shows the empty state for a list without a load-more affordance', () => {
        expect(resolveListPlaceholder({ ...settled, hasNextPage: true, canLoadMore: false })).toBe('empty');
    });
});
