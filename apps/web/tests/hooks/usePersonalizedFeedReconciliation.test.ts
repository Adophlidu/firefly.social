// @vitest-environment jsdom

import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { usePersonalizedFeedReconciliation } from '#/hooks/usePersonalizedFeedReconciliation.js';

afterEach(cleanup);

describe('usePersonalizedFeedReconciliation', () => {
    test('blocks pagination until a personalized first page replaces the anonymous pages', async () => {
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        const wrapper = ({ children }: { children: ReactNode }) =>
            createElement(QueryClientProvider, { client: queryClient }, children);
        const feedQueryKey = ['feed', 'viewer'];
        const refreshQueryKey = ['feed', 'viewer-refresh'];
        const firstPage = createPageable(['anonymous-first'], createIndicator());
        const secondPage = createPageable(['anonymous-second'], createIndicator(undefined, 'next'));
        queryClient.setQueryData(feedQueryKey, { pageParams: ['', 'next'], pages: [firstPage, secondPage] });
        let finishRefresh!: (value: typeof firstPage) => void;
        const fetchFirstPage = vi.fn(
            () =>
                new Promise<typeof firstPage>((resolve) => {
                    finishRefresh = resolve;
                }),
        );

        const { result } = renderHook(
            () =>
                usePersonalizedFeedReconciliation({
                    enabled: true,
                    feedQueryKey,
                    fetchFirstPage,
                    reconciliationKey: 'viewer',
                    refreshQueryKey,
                }),
            { wrapper },
        );
        expect(result.current).toEqual({ isPersonalized: false, isRefreshing: true });

        const personalizedPage = createPageable(['personalized'], createIndicator());
        await act(async () => finishRefresh(personalizedPage));
        await waitFor(() => expect(result.current).toEqual({ isPersonalized: true, isRefreshing: false }));
        expect(queryClient.getQueryData(feedQueryKey)).toEqual({
            pageParams: [''],
            pages: [personalizedPage],
        });
    });

    test('settles in anonymous mode when first-page reconciliation fails', async () => {
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        const wrapper = ({ children }: { children: ReactNode }) =>
            createElement(QueryClientProvider, { client: queryClient }, children);
        const feedQueryKey = ['feed', 'viewer'];
        const anonymousData = {
            pageParams: [''],
            pages: [createPageable(['anonymous'], createIndicator())],
        };
        queryClient.setQueryData(feedQueryKey, anonymousData);

        const { result } = renderHook(
            () =>
                usePersonalizedFeedReconciliation({
                    enabled: true,
                    feedQueryKey,
                    fetchFirstPage: () => Promise.reject(new Error('unavailable')),
                    reconciliationKey: 'viewer',
                    refreshQueryKey: ['feed', 'viewer-refresh'],
                }),
            { wrapper },
        );

        await waitFor(() => expect(result.current).toEqual({ isPersonalized: false, isRefreshing: false }));
        expect(queryClient.getQueryData(feedQueryKey)).toEqual(anonymousData);
    });
});
