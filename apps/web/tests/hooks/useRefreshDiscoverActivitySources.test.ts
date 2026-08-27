// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { createIndicator, createNextIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { useRefreshDiscoverActivitySources } from '#/hooks/useRefreshDiscoverActivitySources.js';
import type { ActivitiesItem } from '#/providers/types/Firefly.js';

function createActivity(id: string, source: Source.Article | Source.DAOs, timestamp: number) {
    return { id, source, timestamp } as ActivitiesItem;
}

afterEach(cleanup);

describe('useRefreshDiscoverActivitySources', () => {
    test('merges successful source pages while retaining a failed source and its cursor', async () => {
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        const wrapper = ({ children }: { children: ReactNode }) =>
            createElement(QueryClientProvider, { client: queryClient }, children);
        const feedQueryKey = ['activities', 'viewer'];
        const firstIndicator = createIndicator(undefined, 'initial', 5);
        const articleCursor = createNextIndicator(firstIndicator, 'article-cursor');
        const daoCursor = createNextIndicator(firstIndicator, 'dao-cursor');
        const firstPage = createPageable(
            [createActivity('old-article', Source.Article, 1), createActivity('dao', Source.DAOs, 50)],
            firstIndicator,
            createNextIndicator(
                firstIndicator,
                JSON.stringify({ [Source.Article]: articleCursor, [Source.DAOs]: daoCursor }),
            ),
        );
        queryClient.setQueryData(feedQueryKey, {
            pageParams: ['initial', 'old-next'],
            pages: [firstPage, createPageable([], createIndicator(undefined, 'old-next'))],
        });
        const personalizedArticleCursor = createNextIndicator(firstIndicator, 'personalized-article-cursor');
        const fetchFirstPage = vi.fn((source: Source.Article | Source.DAOs) => {
            if (source === Source.DAOs) return Promise.reject(new Error('Snapshot unavailable'));
            return Promise.resolve(
                createPageable(
                    [createActivity('personalized-article', Source.Article, 100)],
                    createIndicator(undefined, '', 5),
                    personalizedArticleCursor,
                ),
            );
        });

        const { result } = renderHook(
            () =>
                useRefreshDiscoverActivitySources({
                    feedQueryKey,
                    fetchFirstPage,
                    reconciliationKey: 'viewer',
                    sources: [Source.Article, Source.DAOs],
                }),
            { wrapper },
        );
        expect(result.current.isRefreshing).toBe(true);

        await waitFor(() => expect(result.current.isRefreshing).toBe(false));
        expect(result.current.refreshedSources).toEqual([Source.Article]);
        const data = queryClient.getQueryData<{
            pageParams: string[];
            pages: Array<{ data: ActivitiesItem[]; nextIndicator?: { id: string } }>;
        }>(feedQueryKey);
        expect(data?.pages).toHaveLength(1);
        expect(data?.pages[0]?.data.map((item) => item.id)).toEqual(['personalized-article', 'dao']);
        const cursors = JSON.parse(data?.pages[0]?.nextIndicator?.id ?? '{}') as Record<string, { id: string }>;
        expect(cursors[Source.Article]?.id).toBe('personalized-article-cursor');
        expect(cursors[Source.DAOs]?.id).toBe('dao-cursor');
    });
});
