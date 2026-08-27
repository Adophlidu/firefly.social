// @vitest-environment jsdom

import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { useHomeFeedInitialData } from '#/hooks/useHomeFeedInitialData.js';

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('useHomeFeedInitialData', () => {
    test('keeps the original seed timestamp across query GC and a route remount', () => {
        vi.useFakeTimers();
        vi.setSystemTime(1_000);
        const queryClient = new QueryClient();
        const wrapper = ({ children }: { children: ReactNode }) =>
            createElement(QueryClientProvider, { client: queryClient }, children);
        const anonymousQueryKey = ['feed', 'anonymous'];
        const initialData = {
            pageParams: [''],
            pages: [createPageable(['seed'], createIndicator())],
        };

        const firstRender = renderHook(
            () => useHomeFeedInitialData({ anonymousQueryKey, initialData, isAnonymous: true }),
            { wrapper },
        );
        expect(firstRender.result.current).toEqual({ initialData, initialDataUpdatedAt: 1_000 });

        firstRender.unmount();
        queryClient.removeQueries({ queryKey: anonymousQueryKey });
        vi.setSystemTime(3_601_000);
        const secondRender = renderHook(
            () => useHomeFeedInitialData({ anonymousQueryKey, initialData, isAnonymous: true }),
            { wrapper },
        );

        expect(secondRender.result.current).toEqual({ initialData, initialDataUpdatedAt: 1_000 });
    });

    test('assigns a new timestamp to a fresh Flight seed identity', () => {
        vi.useFakeTimers();
        vi.setSystemTime(1_000);
        const queryClient = new QueryClient();
        const wrapper = ({ children }: { children: ReactNode }) =>
            createElement(QueryClientProvider, { client: queryClient }, children);
        const anonymousQueryKey = ['feed', 'anonymous'];
        const firstSeed = {
            pageParams: [''],
            pages: [createPageable(['first-seed'], createIndicator())],
        };
        const firstRender = renderHook(
            () => useHomeFeedInitialData({ anonymousQueryKey, initialData: firstSeed, isAnonymous: true }),
            { wrapper },
        );
        expect(firstRender.result.current.initialDataUpdatedAt).toBe(1_000);

        firstRender.unmount();
        vi.setSystemTime(2_000);
        const secondSeed = {
            pageParams: [''],
            pages: [createPageable(['second-seed'], createIndicator())],
        };
        const secondRender = renderHook(
            () => useHomeFeedInitialData({ anonymousQueryKey, initialData: secondSeed, isAnonymous: true }),
            { wrapper },
        );
        expect(secondRender.result.current.initialDataUpdatedAt).toBe(2_000);
    });

    test('adopts only the live anonymous first page for a viewer query', () => {
        const queryClient = new QueryClient();
        const wrapper = ({ children }: { children: ReactNode }) =>
            createElement(QueryClientProvider, { client: queryClient }, children);
        const anonymousQueryKey = ['feed', 'anonymous'];
        const firstPage = createPageable(['first'], createIndicator());
        const secondPage = createPageable(['second'], createIndicator(undefined, 'next'));
        queryClient.setQueryData(
            anonymousQueryKey,
            { pageParams: ['', 'next'], pages: [firstPage, secondPage] },
            { updatedAt: 42 },
        );

        const { result } = renderHook(
            () =>
                useHomeFeedInitialData({
                    anonymousQueryKey,
                    initialData: {
                        pageParams: [''],
                        pages: [createPageable(['stale-rsc-seed'], createIndicator())],
                    },
                    isAnonymous: false,
                }),
            { wrapper },
        );

        expect(result.current).toEqual({
            initialData: { pageParams: [''], pages: [firstPage] },
            initialDataUpdatedAt: 42,
        });
    });
});
