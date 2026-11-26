// @vitest-environment jsdom

import { MetadataAttributeType, Source } from '@dimensiondev/enums';
import type { InfiniteQueryResultLike } from '@dimensiondev/ui/ListInPage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';

import { useFilteredTakes } from '#/components/Takes/hooks/useFilteredTakes.js';
import type { Ltp1ResolvedTokenAsset } from '#/helpers/ltp1/assets.js';
import { ltp1TokenEnvelope } from '#/helpers/ltp1/producers/token.js';
import { LTP1_CONTEXT_ATTRIBUTE_KEY } from '#/helpers/ltp1/protocol.js';
import { isTakeAboutTokenAssets, type TakeListItem, toTakeListItem } from '#/helpers/takes/take.js';
import type { Post } from '#/providers/types/SocialMedia.js';

vi.mock('#/services/getTakeLiveBadge.js', () => ({ getTakeLiveBadge: vi.fn() }));

const USDC_MAINNET = 'eip155:1/erc20:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const USDC_BASE = 'eip155:8453/erc20:0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
const IMPOSTOR = 'eip155:8453/erc20:0x1111111111111111111111111111111111111111';

function asset(assetId: string): Ltp1ResolvedTokenAsset {
    const [network] = assetId.split('/');
    return {
        assetId,
        network,
        kind: 'fungible-token',
        standard: 'erc20',
        name: 'USD Coin',
        symbol: 'USDC',
        decimals: 6,
    };
}

function take(postId: string, assetId: string): TakeListItem {
    return toTakeListItem({
        postId,
        source: Source.Lens,
        sendFrom: { id: '0x2F205D5bbDB60c170adF81Fb6C0F2F79331f3fAE' },
        author: { profileId: '0xabc' },
        metadata: {
            locale: '',
            attributes: [
                {
                    key: LTP1_CONTEXT_ATTRIBUTE_KEY,
                    type: MetadataAttributeType.JSON,
                    value: JSON.stringify(ltp1TokenEnvelope(asset(assetId))),
                },
            ],
        },
    } as unknown as Post);
}

function queryResult(items: TakeListItem[]) {
    return {
        data: items,
        hasNextPage: true,
        isFetching: false,
        isFetchingNextPage: false,
        fetchNextPage: vi.fn(() => Promise.resolve()),
    } as unknown as InfiniteQueryResultLike<TakeListItem> & { fetchNextPage: ReturnType<typeof vi.fn> };
}

function wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: new QueryClient() }, children);
}

const pageAssetIds = [USDC_MAINNET, USDC_BASE];
const acceptItem = (item: TakeListItem) => item.kind === 'take' && isTakeAboutTokenAssets(item.context, pageAssetIds);

describe('useFilteredTakes acceptItem', () => {
    test('drops same-symbol impostors and keeps loading pages while the list is sparse', () => {
        const result = queryResult([take('1', USDC_MAINNET), take('2', IMPOSTOR), take('3', USDC_BASE)]);
        const { result: hook } = renderHook(
            () => useFilteredTakes({ scopeKey: 'token:usd-coin:all', acceptItem, queryResult: result }),
            { wrapper },
        );
        expect(hook.current.data.map((item) => item.post.postId)).toEqual(['1', '3']);
        expect(result.fetchNextPage).toHaveBeenCalledTimes(1);
        expect(hook.current.isFetching).toBe(true);
    });

    test('without acceptItem the list is the query result as is', () => {
        const result = queryResult([take('1', USDC_MAINNET), take('2', IMPOSTOR)]);
        const { result: hook } = renderHook(
            () => useFilteredTakes({ scopeKey: `token:${USDC_MAINNET}`, queryResult: result }),
            { wrapper },
        );
        expect(hook.current.data.map((item) => item.post.postId)).toEqual(['1', '2']);
        expect(result.fetchNextPage).not.toHaveBeenCalled();
    });
});
