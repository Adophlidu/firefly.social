// @vitest-environment jsdom

import { MetadataAttributeType, Source } from '@dimensiondev/enums';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode, Suspense } from 'react';
import { describe, expect, test, vi } from 'vitest';

const { getLensTakes } = vi.hoisted(() => ({ getLensTakes: vi.fn() }));
vi.mock('#/providers/lens/getLensTakes.js', () => ({ getLensTakes }));
vi.mock('#/services/getTakeLiveBadge.js', () => ({ getTakeLiveBadge: vi.fn() }));

import { useTakes } from '#/components/Takes/hooks/useTakes.js';
import { ltp1TokenEnvelope } from '#/helpers/ltp1/producers/token.js';
import { LTP1_CONTEXT_ATTRIBUTE_KEY } from '#/helpers/ltp1/protocol.js';
import { FIREFLY_LENS_APP_ADDRESS } from '#/helpers/takes/take.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const CONTEXT = {
    key: LTP1_CONTEXT_ATTRIBUTE_KEY,
    type: MetadataAttributeType.JSON,
    value: JSON.stringify(
        ltp1TokenEnvelope({
            assetId: 'eip155:1/erc20:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
            network: 'eip155:1',
            kind: 'fungible-token',
            standard: 'erc20',
            name: 'USD Coin',
            symbol: 'USDC',
            decimals: 6,
        }),
    ),
};

function lensPost(postId: string, app: string, withContext: boolean): Post {
    return {
        postId,
        source: Source.Lens,
        sendFrom: { id: app },
        author: { profileId: '0xabc' },
        metadata: { locale: '', attributes: withContext ? [CONTEXT] : [] },
    } as unknown as Post;
}

const POSTS = [
    lensPost('take', FIREFLY_LENS_APP_ADDRESS, true),
    lensPost('other-app', '0x' + '8'.repeat(40), true),
    lensPost('legacy', '0x' + '3'.repeat(40), false),
];

function wrapper({ children }: { children: ReactNode }) {
    return createElement(
        QueryClientProvider,
        { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
        createElement(Suspense, { fallback: null }, children),
    );
}

describe('useTakes', () => {
    test('a feed lists the Takes only', async () => {
        getLensTakes.mockResolvedValueOnce({ data: POSTS, nextIndicator: undefined });
        const { result } = renderHook(() => useTakes({ queryKey: ['feed'], query: { kind: 'discover' } }), {
            wrapper,
        });
        await waitFor(() => expect(result.current.data).toHaveLength(1));
        expect(result.current.data[0]).toMatchObject({ kind: 'take', post: { postId: 'take' } });
    });

    test('a surface keeps the other posts as plain comments, in feed order', async () => {
        getLensTakes.mockResolvedValueOnce({ data: POSTS, nextIndicator: undefined });
        const { result } = renderHook(
            () =>
                useTakes({
                    queryKey: ['surface'],
                    query: { kind: 'surface', tags: { oneOf: ['ltp1'] } },
                    withComments: true,
                    suspense: true,
                    narrowing: { scopeKey: 'surface' },
                }),
            { wrapper },
        );
        await waitFor(() => expect(result.current?.data).toHaveLength(3));
        expect(result.current.data.map((item) => [item.post.postId, item.kind])).toEqual([
            ['take', 'take'],
            ['other-app', 'comment'],
            ['legacy', 'comment'],
        ]);
    });
});
