import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { loading, noResultsFallback, virtualList } = vi.hoisted(() => ({
    loading: vi.fn(() => createElement('div', { 'data-testid': 'loading' })),
    noResultsFallback: vi.fn(() => createElement('div', { 'data-testid': 'no-results' })),
    virtualList: vi.fn(() => createElement('div', { 'data-testid': 'list' })),
}));

vi.mock('@lingui/react/macro', () => ({
    Trans: ({ children }: { children?: unknown }) => children,
}));
vi.mock('#/Loading.js', () => ({ Loading: loading }));
vi.mock('#/NoResultsFallback.js', () => ({ NoResultsFallback: noResultsFallback }));
vi.mock('#/VirtualList.js', () => ({ VirtualList: virtualList }));
vi.mock('#/VirtualListFooter.js', () => ({ VirtualListFooter: () => null }));

import { ListInPage } from '#/ListInPage.js';

const fetchNextPage = () => Promise.resolve();

describe('ListInPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test('shows loading instead of no-results while an empty list is still fetching', () => {
        const html = renderToStaticMarkup(
            createElement(ListInPage, {
                queryResult: {
                    data: [],
                    fetchNextPage,
                    hasNextPage: false,
                    isFetching: true,
                    isFetchingNextPage: false,
                },
            }),
        );

        expect(html).toContain('data-testid="loading"');
        expect(loading).toHaveBeenCalled();
        expect(noResultsFallback).not.toHaveBeenCalled();
        expect(virtualList).not.toHaveBeenCalled();
    });

    test('shows no-results when an empty list has finished fetching', () => {
        const html = renderToStaticMarkup(
            createElement(ListInPage, {
                queryResult: {
                    data: [],
                    fetchNextPage,
                    hasNextPage: false,
                    isFetching: false,
                    isFetchingNextPage: false,
                },
            }),
        );

        expect(html).toContain('data-testid="no-results"');
        expect(noResultsFallback).toHaveBeenCalled();
        expect(loading).not.toHaveBeenCalled();
    });
});
