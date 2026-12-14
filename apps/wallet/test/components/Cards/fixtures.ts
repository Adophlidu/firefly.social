import type { BuybackOffer, CollectionItem, RenaissActivity } from '@dimensiondev/renaiss/types';

/** 18-decimal USDT base units of a whole-dollar amount. */
export function usdt(dollars: number) {
    return `${dollars}${'0'.repeat(18)}`;
}

export function offerFixture(overrides: Partial<BuybackOffer> = {}): BuybackOffer {
    return {
        packId: 'pack-1',
        vendingMachineAddress: '0x0000000000000000000000000000000000000001',
        buybackAuthorization: {
            buybackIds: ['buyback-1'],
            token: '0x0000000000000000000000000000000000000003',
            amount: usdt(17),
        },
        buybackAmountInUsdt: usdt(17),
        buybackBaseValueInUsd: '2000',
        expiresAt: new Date(Date.now() + 21 * 3_600_000 + 30 * 60_000).toISOString(),
        tokenId: '109',
        settlementId: null,
        cardName: '#109 Timburr',
        setName: 'PSA 10 Gem Mint 2001 Pokemon Japanese Expedition',
        cardNumber: '109',
        tier: 'B',
        frontImageUrl: 'https://example.com/109.png',
        ...overrides,
    };
}

export function itemFixture(tokenId: string, offer: BuybackOffer | null = null): CollectionItem {
    return {
        key: offer ? `offer-${tokenId}` : `card-${tokenId}`,
        card: {
            tokenId,
            name: `Card ${tokenId}`,
            setName: 'PSA 10 Gem Mint 2001 Pokemon Japanese Expedition',
            frontImageUrl: `https://example.com/${tokenId}.png`,
            buybackBaseValueInUsd: offer?.buybackBaseValueInUsd ?? '32500',
            tier: 'B',
        },
        offer,
    };
}

export function activityFixture(overrides: Partial<RenaissActivity> = {}): RenaissActivity {
    return {
        type: 'gacha-v3-pull',
        user: '0x0000000000000000000000000000000000000002',
        timestamp: '1760000000',
        txHash: '0xabc',
        ordinal: '0',
        tokenId: '0',
        tokenAmount: '1',
        priceInUsdt: usdt(28),
        totalAmount: null,
        item: { tokenId: '0', name: 'PANDORA 28', imageUrl: 'https://example.com/pack.png' },
        card: {
            tokenId: '109',
            name: '#109 Timburr',
            tier: 'B',
            buybackBaseValueInUsd: '2000',
            frontImageUrl: 'https://example.com/109.png',
            psaCert: null,
            packId: null,
            packSlug: null,
            packName: 'PANDORA 28',
            onChainPackId: null,
        },
        ...overrides,
    };
}
