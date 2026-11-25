import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { loading, loadErrorFallback, noResultsFallback, virtualList } = vi.hoisted(() => ({
    loading: vi.fn(() => createElement('div', { 'data-testid': 'loading' })),
    loadErrorFallback: vi.fn(() => createElement('div', { 'data-testid': 'load-error' })),
    noResultsFallback: vi.fn(() => createElement('div', { 'data-testid': 'no-results' })),
    virtualList: vi.fn(() => createElement('div', { 'data-testid': 'list' })),
}));

vi.mock('@lingui/react/macro', () => ({
    Trans: ({ children }: { children?: unknown }) => children,
}));
vi.mock('#/Loading.js', () => ({ Loading: loading }));
vi.mock('#/LoadErrorFallback.js', () => ({ LoadErrorFallback: loadErrorFallback }));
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

    test('shows the load error instead of no-results when the empty list failed', () => {
        const refetch = vi.fn(() => Promise.resolve());
        const html = renderToStaticMarkup(
            createElement(ListInPage, {
                queryResult: {
                    data: [],
                    fetchNextPage,
                    hasNextPage: false,
                    isFetching: false,
                    isFetchingNextPage: false,
                    isError: true,
                    refetch,
                },
            }),
        );

        expect(html).toContain('data-testid="load-error"');
        expect(noResultsFallback).not.toHaveBeenCalled();
        const [props] = loadErrorFallback.mock.calls[0] as unknown as [{ onRetry?: () => void }];
        props.onRetry?.();
        expect(refetch).toHaveBeenCalledOnce();
    });

    test('keeps the rows when a later page failed', () => {
        const html = renderToStaticMarkup(
            createElement(ListInPage, {
                queryResult: {
                    data: ['a'],
                    fetchNextPage,
                    hasNextPage: true,
                    isFetching: false,
                    isFetchingNextPage: false,
                    isError: true,
                },
            }),
        );

        expect(html).toContain('data-testid="list"');
        expect(loadErrorFallback).not.toHaveBeenCalled();
    });
});
