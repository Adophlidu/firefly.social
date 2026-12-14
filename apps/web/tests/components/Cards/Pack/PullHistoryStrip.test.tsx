/// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PullHistoryStrip } from '#/components/Cards/Pack/PullHistoryStrip.js';
import { TIER_COLORS } from '@dimensiondev/renaiss/constants';
import { getCardPackPullHistory } from '#/providers/firefly/cards/getCardPackPullHistory.js';
import type { PullHistoryResponse } from '@dimensiondev/renaiss/types';

vi.mock('#/providers/firefly/cards/getCardPackPullHistory.js', () => ({ getCardPackPullHistory: vi.fn() }));
vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href, ...rest }: { children?: ReactNode; href: string }) =>
        createElement('a', { href, ...rest }, children),
}));
vi.mock('#/esm/Image.js', () => ({
    Image: ({ src, alt }: { src: string; alt: string }) => createElement('img', { src, alt }),
}));
vi.mock('#/components/Cards/shared/CardHoverTooltip.js', () => ({
    CardHoverTooltip: ({ children }: { children: ReactNode }) => children,
}));

function page(offset: number, hasMore = true): PullHistoryResponse {
    return {
        cardPack: {} as PullHistoryResponse['cardPack'],
        buybackWindowSeconds: 600,
        pulls: [
            {
                tokenId: `token-${offset}`,
                name: `Card ${offset}`,
                tier: 'C',
                buybackBaseValueInUsd: '5100',
                frontImageUrl: null,
            },
        ],
        pagination: { limit: 20, offset, hasMore },
    };
}

function renderStrip() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={client}>
            <PullHistoryStrip slug="pandora-48" />
        </QueryClientProvider>,
    );
}

beforeEach(() => {
    vi.mocked(getCardPackPullHistory).mockReset();
    vi.mocked(getCardPackPullHistory).mockImplementation(async (_slug, options) => page(options?.offset ?? 0));
});
afterEach(cleanup);

describe('PullHistoryStrip', () => {
    it('keeps loading pages while the row does not overflow, capped at five', async () => {
        // jsdom lays nothing out: scrollWidth === clientWidth === 0, so the row never overflows.
        renderStrip();

        await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(5));
        expect(getCardPackPullHistory).toHaveBeenCalledTimes(5);
        expect(vi.mocked(getCardPackPullHistory).mock.calls.map(([, options]) => options?.offset)).toEqual([
            0, 1, 2, 3, 4,
        ]);
    });

    it('stops when the backend has no more pulls', async () => {
        vi.mocked(getCardPackPullHistory).mockImplementation(async (_slug, options) =>
            page(options?.offset ?? 0, (options?.offset ?? 0) < 1),
        );
        renderStrip();

        await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(2));
        expect(getCardPackPullHistory).toHaveBeenCalledTimes(2);
    });

    it('labels the tier as plain text in the tier color', async () => {
        vi.mocked(getCardPackPullHistory).mockResolvedValue(page(0, false));
        renderStrip();

        const label = await screen.findByText('Tier C');
        expect(label.style.color).not.toBe('');
        expect(label.getAttribute('style')?.toLowerCase()).toContain(
            // jsdom normalizes hex to rgb; compare through a probe element.
            (() => {
                const probe = document.createElement('span');
                probe.style.color = TIER_COLORS.C.background;
                return probe.style.color;
            })(),
        );
    });
});
