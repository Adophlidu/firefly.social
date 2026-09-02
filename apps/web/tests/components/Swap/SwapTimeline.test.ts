// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { SwapTimeline } from '#/components/Swap/SwapTimeline.js';
import type { SwapActivity } from '#/providers/types/Firefly.js';

const { fetchNextPage, resolveRenderableSwapActivityPresentation, state, useSuspenseInfiniteQuery } = vi.hoisted(
    () => ({
        fetchNextPage: vi.fn(),
        resolveRenderableSwapActivityPresentation: vi.fn(),
        state: {
            hasNextPage: false,
            isLogin: true,
            pages: [] as Array<{ data: SwapActivity[] } | null>,
            selectedChainId: 137,
        },
        useSuspenseInfiniteQuery: vi.fn(),
    }),
);

vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@tanstack/react-query', () => ({ useSuspenseInfiniteQuery }));
vi.mock('@lingui/react/macro', () => ({ Trans: ({ children }: { children?: ReactNode }) => children }));

vi.mock('#/components/ListInPage.js', () => ({
    ListInPage: ({
        queryResult,
        VirtualListProps,
    }: {
        queryResult: { data: SwapActivity[] };
        VirtualListProps: { itemContent: (index: number, item: SwapActivity) => ReactNode };
    }) =>
        createElement(
            'div',
            null,
            queryResult.data.map((item, index) =>
                createElement('div', { key: item.hash }, VirtualListProps.itemContent(index, item)),
            ),
        ),
}));
vi.mock('#/components/NotLoginFallback.js', () => ({ NotLoginFallback: () => null }));
vi.mock('#/components/Swap/SwapActivityItem.js', () => ({
    SwapActivityItem: ({
        activity,
        surface,
        tokenChainId,
        tokenAddress,
    }: {
        activity: SwapActivity;
        surface?: string;
        tokenChainId?: number;
        tokenAddress?: string;
    }) =>
        createElement('div', {
            'data-testid': 'swap-item',
            'data-hash': activity.hash,
            'data-surface': surface ?? '',
            'data-token-chain-id': tokenChainId?.toString() ?? '',
            'data-token-address': tokenAddress ?? '',
        }),
}));
vi.mock('#/helpers/resolveExploreUrl.js', () => ({ resolveExploreUrl: () => '/explore' }));
vi.mock('#/helpers/resolveSwapActivityPresentation.js', () => ({ resolveRenderableSwapActivityPresentation }));
vi.mock('#/hooks/useCurrentProfile.js', () => ({ useCurrentProfileIds: () => [] }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => state.isLogin }));
vi.mock('#/providers/firefly/endpoint/getFollowingSwapTimeline.js', () => ({
    getFollowingSwapTimeline: vi.fn(),
}));
vi.mock('#/providers/firefly/endpoint/getSwapTimelineByAddress.js', () => ({
    getSwapTimelineByAddress: vi.fn(),
}));
vi.mock('#/store/useTransactionsStore.js', () => ({
    useTransactionsStateStore: () => ({ selectedChainId: state.selectedChainId }),
}));

function createActivity(hash: string): SwapActivity {
    return {
        owner: '0x1111111111111111111111111111111111111111',
        chain_id: 1,
        tx_status: 'success',
        error_msg: '',
        hash,
        router_address: '',
        dex_name: '',
        dex_logo: '',
        timestamp: '1',
        block_number: '1',
        from_token: null,
        to_token: null,
        source: '',
        like_count: 0,
        is_like: false,
        is_repost: false,
        is_cross_chain: false,
        repost_count: 0,
        followingSources: [],
    };
}

beforeEach(() => {
    state.isLogin = true;
    state.hasNextPage = false;
    state.pages = [];
    state.selectedChainId = 137;
    fetchNextPage.mockReset();
    resolveRenderableSwapActivityPresentation.mockReset();
    resolveRenderableSwapActivityPresentation.mockReturnValue({ kind: 'swap' });
    useSuspenseInfiniteQuery.mockReset();
    useSuspenseInfiniteQuery.mockImplementation(
        ({ select }: { select: (data: { pages: typeof state.pages }) => SwapActivity[] }) => ({
            data: select({ pages: state.pages }),
            fetchNextPage,
            hasNextPage: state.hasNextPage,
            isFetching: false,
            isFetchingNextPage: false,
        }),
    );
});

afterEach(cleanup);

describe('SwapTimeline', () => {
    test('filters unmatched token activities before rendering virtual rows and forwards token context', () => {
        state.pages = [{ data: [createActivity('visible'), createActivity('hidden')] }, null];
        resolveRenderableSwapActivityPresentation.mockImplementation((activity: SwapActivity) =>
            activity.hash === 'hidden' ? null : { kind: 'transaction' },
        );

        render(
            createElement(SwapTimeline, {
                isFollowing: true,
                chainId: 1,
                tokenAddress: '0xtoken',
                ignoreFilters: true,
            }),
        );

        const items = screen.getAllByTestId('swap-item');
        expect(items).toHaveLength(1);
        expect(items[0]?.getAttribute('data-hash')).toBe('visible');
        expect(items[0]?.getAttribute('data-surface')).toBe('token');
        expect(items[0]?.getAttribute('data-token-chain-id')).toBe('1');
        expect(items[0]?.getAttribute('data-token-address')).toBe('0xtoken');
        expect(resolveRenderableSwapActivityPresentation).toHaveBeenCalledTimes(2);
        expect(resolveRenderableSwapActivityPresentation).toHaveBeenNthCalledWith(1, expect.anything(), {
            surface: 'token',
            chainId: 1,
            tokenAddress: '0xtoken',
        });
    });

    test('filters unrenderable ordinary feed activities before creating virtual rows', () => {
        state.pages = [{ data: [createActivity('first'), createActivity('second')] }];
        resolveRenderableSwapActivityPresentation.mockImplementation((activity: SwapActivity) =>
            activity.hash === 'second' ? null : { kind: 'swap' },
        );

        render(createElement(SwapTimeline, { isFollowing: true, tokenAddress: '0xtoken' }));

        const items = screen.getAllByTestId('swap-item');
        expect(items).toHaveLength(1);
        expect(items[0]?.getAttribute('data-hash')).toBe('first');
        expect(items.every((item) => item.getAttribute('data-surface') === '')).toBe(true);
        expect(resolveRenderableSwapActivityPresentation).toHaveBeenCalledTimes(2);
        expect(resolveRenderableSwapActivityPresentation).toHaveBeenNthCalledWith(1, expect.anything());
    });

    test('loads the next page when filtering removes every current row', () => {
        state.hasNextPage = true;
        state.pages = [{ data: [createActivity('hidden')] }];
        resolveRenderableSwapActivityPresentation.mockReturnValue(null);

        render(
            createElement(SwapTimeline, {
                isFollowing: true,
                chainId: 1,
                tokenAddress: '0xtoken',
                ignoreFilters: true,
            }),
        );

        expect(fetchNextPage).toHaveBeenCalledOnce();
        expect(fetchNextPage).toHaveBeenCalledWith({ cancelRefetch: false });
    });
});
