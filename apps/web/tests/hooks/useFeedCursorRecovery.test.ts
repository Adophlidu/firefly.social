// @vitest-environment jsdom

import { type InfiniteData, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { enqueueInfoMessage } = vi.hoisted(() => ({ enqueueInfoMessage: vi.fn() }));

vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueInfoMessage }));

import { useFeedCursorRecovery } from '#/hooks/useFeedCursorRecovery.js';

interface Page {
    data: string[];
    restarted?: true;
}

const queryKey = ['feed', 'discover'];

function setup(data: InfiniteData<Page, string>) {
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKey, data);
    const wrapper = ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client: queryClient }, children);
    const view = renderHook(({ dataUpdatedAt }) => useFeedCursorRecovery(queryKey, dataUpdatedAt), {
        initialProps: { dataUpdatedAt: 1 },
        wrapper,
    });
    return { queryClient, view };
}

describe('useFeedCursorRecovery', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    test('leaves a normally paginated feed alone', () => {
        const data = { pageParams: ['', 'c1'], pages: [{ data: ['a'] }, { data: ['b'] }] };
        const { queryClient } = setup(data);

        expect(queryClient.getQueryData(queryKey)).toBe(data);
        expect(window.scrollTo).not.toHaveBeenCalled();
        expect(enqueueInfoMessage).not.toHaveBeenCalled();
    });

    test('replaces the list with the restarted page, scrolls to the top and notifies once', () => {
        const { queryClient, view } = setup({
            pageParams: ['', 'c1', 'c2'],
            pages: [{ data: ['a'] }, { data: ['b'] }, { data: ['fresh'], restarted: true }],
        });

        expect(queryClient.getQueryData(queryKey)).toEqual({ pageParams: [''], pages: [{ data: ['fresh'] }] });
        expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
        expect(enqueueInfoMessage).toHaveBeenCalledTimes(1);

        view.rerender({ dataUpdatedAt: 2 });
        expect(enqueueInfoMessage).toHaveBeenCalledTimes(1);
    });

    test('recovers again when a later cursor expires', () => {
        const { queryClient, view } = setup({
            pageParams: ['', 'c1'],
            pages: [{ data: ['a'] }, { data: ['fresh'], restarted: true }],
        });

        queryClient.setQueryData<InfiniteData<Page, string>>(queryKey, {
            pageParams: ['', 'c3'],
            pages: [{ data: ['fresh'] }, { data: ['fresher'], restarted: true }],
        });
        view.rerender({ dataUpdatedAt: 2 });

        expect(queryClient.getQueryData(queryKey)).toEqual({ pageParams: [''], pages: [{ data: ['fresher'] }] });
        expect(enqueueInfoMessage).toHaveBeenCalledTimes(2);
    });
});
