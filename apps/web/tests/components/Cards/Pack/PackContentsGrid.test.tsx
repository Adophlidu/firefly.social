/// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { groupPackContents, PackContentsGrid } from '#/components/Cards/Pack/PackContentsGrid.js';
import { getCardPackContents } from '#/providers/firefly/cards/getCardPackContents.js';
import type { GachaCard, PackContentsResponse } from '@dimensiondev/renaiss/types';

vi.mock('#/providers/firefly/cards/getCardPackContents.js', () => ({ getCardPackContents: vi.fn() }));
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

function card(overrides: Partial<GachaCard>): GachaCard {
    return {
        tokenId: null,
        name: null,
        tier: 'S',
        buybackBaseValueInUsd: '32500',
        frontImageUrl: null,
        psaCert: null,
        packId: null,
        packSlug: 'pandora-48',
        packName: 'PANDORA 48',
        onChainPackId: null,
        ...overrides,
    };
}

function response(cards: GachaCard[]): PackContentsResponse {
    return { cards, items: cards, pagination: { total: cards.length, limit: 20, offset: 0, hasMore: false } };
}

function renderGrid(tier = 'S') {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const grid = (tier: string) => (
        <QueryClientProvider client={client}>
            <PackContentsGrid slug="pandora-48" tier={tier} />
        </QueryClientProvider>
    );
    const view = render(grid(tier));
    return { ...view, switchTier: (tier: string) => view.rerender(grid(tier)) };
}

// A braced body: a hook that returns the mock would register it as a cleanup and call it without arguments.
beforeEach(() => {
    vi.mocked(getCardPackContents).mockReset();
});
afterEach(cleanup);

describe('groupPackContents', () => {
    it('groups by tokenId, else by name + PSA cert, keeping first-seen order', () => {
        const groups = groupPackContents([
            card({ tokenId: '1', name: 'Slowking' }),
            card({ name: 'Mew', psaCert: '99' }),
            card({ tokenId: '1', name: 'Slowking' }),
            card({ name: 'Mew', psaCert: '99' }),
            card({ name: 'Mew', psaCert: '98' }),
        ]);
        expect(groups.map((group) => [group.key, group.count])).toEqual([
            ['1', 2],
            ['Mew#99', 2],
            ['Mew#98', 1],
        ]);
    });

    it('never merges cards that carry no identity', () => {
        expect(groupPackContents([card({}), card({})])).toHaveLength(2);
    });
});

describe('PackContentsGrid', () => {
    it('requests the selected tier and shows an x2 badge on duplicated cards', async () => {
        vi.mocked(getCardPackContents).mockResolvedValue(
            response([
                card({ tokenId: '1', name: 'Slowking' }),
                card({ tokenId: '1', name: 'Slowking' }),
                card({ name: 'Mew', psaCert: '7' }),
            ]),
        );
        renderGrid();

        expect(await screen.findByText('x2')).toBeTruthy();
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
        expect(getCardPackContents).toHaveBeenCalledWith('pandora-48', { tier: 'S', limit: 20, offset: 0 });
        // Only cards with a tokenId link to the card detail.
        expect(screen.getByRole('link', { name: 'Slowking' }).getAttribute('href')).toContain('/card/1');
        expect(screen.queryByRole('link', { name: 'Mew' })).toBeNull();
        expect(screen.getAllByText('$325')).toHaveLength(2);
    });

    it('keeps the previous tier dimmed while the next tier loads, then swaps', async () => {
        let resolveTierA: (value: PackContentsResponse) => void = () => {};
        vi.mocked(getCardPackContents).mockImplementation((_, options) =>
            options?.tier === 'S'
                ? Promise.resolve(response([card({ tokenId: '1', name: 'Slowking' })]))
                : new Promise((resolve) => (resolveTierA = resolve)),
        );
        const { switchTier } = renderGrid();
        await screen.findByRole('link', { name: 'Slowking' });

        switchTier('A');
        // The old grid stays (no skeleton), dimmed and inert, so the sticky rip panel does not move.
        const busy = screen.getByRole('link', { name: 'Slowking' }).closest('[aria-busy]');
        expect(busy?.getAttribute('aria-busy')).toBe('true');
        expect(busy?.className).toContain('opacity-50');

        resolveTierA(response([card({ tokenId: '2', name: 'Mew', tier: 'A' })]));
        await screen.findByRole('link', { name: 'Mew' });
        await waitFor(() => expect(screen.queryByRole('link', { name: 'Slowking' })).toBeNull());
        expect(screen.getByRole('link', { name: 'Mew' }).closest('[aria-busy]')?.getAttribute('aria-busy')).toBe(
            'false',
        );
    });

    it('shows the syncing empty state when the backend cache is empty', async () => {
        vi.mocked(getCardPackContents).mockResolvedValue(response([]));
        renderGrid();

        expect(await screen.findByText('Pack contents are being synced. Ripping still works.')).toBeTruthy();
    });
});
