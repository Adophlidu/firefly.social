/// @vitest-environment jsdom
import type { BuybackOffer } from '@dimensiondev/renaiss/types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useOfferCardDetails } from '#/hooks/cards/useOfferCardDetails.js';

const { getCard } = vi.hoisted(() => ({ getCard: vi.fn() }));

vi.mock('#/providers/firefly/cards/getCard.js', () => ({ getCard }));

function render(offers: BuybackOffer[]) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return renderHook(() => useOfferCardDetails(offers), { wrapper });
}

/** A v2 offer: no card fields. */
function v2Offer(tokenId: string, extra?: Partial<BuybackOffer>): BuybackOffer {
    return {
        packId: 'pack',
        vendingMachineAddress: '0xvm',
        buybackAuthorization: { buybackIds: [`0x${tokenId}`], token: '0xusdt', amount: '1' },
        buybackAmountInUsdt: '23332500000000000000',
        tokenId,
        settlementId: `0x${tokenId}`,
        packSlug: 'pandora-48',
        ...extra,
    };
}

function detail(tokenId: string) {
    return {
        collectible: {
            tokenId,
            name: `#${tokenId} Timburr`,
            setName: 'Expedition',
            cardNumber: tokenId,
            frontImageUrl: `https://example.com/${tokenId}.png`,
            backImageUrl: `https://example.com/${tokenId}-back.png`,
        },
        pricing: null,
        activities: null,
    };
}

beforeEach(() => {
    getCard.mockReset();
});

describe('useOfferCardDetails', () => {
    test('fills the offers without card fields from the card detail, once per card', async () => {
        getCard.mockImplementation(async (tokenId: string) => detail(tokenId));
        const { result } = render([v2Offer('1'), v2Offer('2'), v2Offer('1', { settlementId: '0xdup' })]);

        expect(result.current.pendingTokenIds).toEqual(new Set(['1', '2']));
        expect(result.current.offers[0]?.cardName).toBeUndefined();

        await waitFor(() => expect(result.current.pendingTokenIds.size).toBe(0));
        expect(getCard).toHaveBeenCalledTimes(2);
        expect(result.current.offers.map((offer) => offer.cardName)).toEqual([
            '#1 Timburr',
            '#2 Timburr',
            '#1 Timburr',
        ]);
        expect(result.current.offers[1]).toMatchObject({
            setName: 'Expedition',
            frontImageUrl: 'https://example.com/2.png',
            backImageUrl: 'https://example.com/2-back.png',
        });
        // The detail has no BBBV: the offer keeps none.
        expect(result.current.offers[1]?.buybackBaseValueInUsd).toBeUndefined();
    });

    test('skips offers that already carry the card fields', () => {
        const offer = v2Offer('3', { cardName: 'Onix', frontImageUrl: 'https://example.com/3.png' });
        const { result } = render([offer]);

        expect(getCard).not.toHaveBeenCalled();
        expect(result.current.offers).toEqual([offer]);
        expect(result.current.pendingTokenIds.size).toBe(0);
    });

    test('keeps the bare offer when the detail fails', async () => {
        getCard.mockRejectedValue(new Error('down'));
        const offer = v2Offer('4');
        const { result } = render([offer]);

        // The hook retries once (1 s back-off) before it gives up.
        await waitFor(() => expect(result.current.pendingTokenIds.size).toBe(0), { timeout: 3000 });
        expect(getCard).toHaveBeenCalledTimes(2);
        expect(result.current.offers).toEqual([offer]);
    });
});
