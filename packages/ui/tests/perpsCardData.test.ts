import { describe, expect, it } from 'vitest';

import { parsePerpsCardPayload, parsePerpsMarket, perpsDexOf } from '#/perpsCardData.js';

const SITE = 'https://firefly.social';

const MAIN_DEX = [
    {
        universe: [
            { name: 'BTC', szDecimals: 5, maxLeverage: 40 },
            { name: 'MATIC', szDecimals: 1, maxLeverage: 20, isDelisted: true },
        ],
    },
    [
        {
            markPx: '84000.0',
            prevDayPx: '80000.0',
            funding: '0.0000125',
            openInterest: '100.5',
            dayNtlVlm: '1500000000',
        },
        { markPx: '0.2', prevDayPx: '0.2', funding: '0', openInterest: '0', dayNtlVlm: '0' },
    ],
];

describe('parsePerpsCardPayload', () => {
    it('accepts main-dex and builder-dex coins', () => {
        expect(parsePerpsCardPayload({ coin: 'BTC' })).toEqual({ coin: 'BTC' });
        expect(parsePerpsCardPayload({ coin: 'kPEPE' })).toEqual({ coin: 'kPEPE' });
        expect(parsePerpsCardPayload({ coin: 'xyz:TSLA' })).toEqual({ coin: 'xyz:TSLA' });
    });

    it('rejects a missing, suffixed or malformed coin', () => {
        expect(parsePerpsCardPayload({})).toBeNull();
        expect(parsePerpsCardPayload({ coin: 1 })).toBeNull();
        expect(parsePerpsCardPayload({ coin: 'BTC-USDC' })).toBeNull();
        expect(parsePerpsCardPayload({ coin: 'XYZ:TSLA' })).toBeNull();
        expect(parsePerpsCardPayload({ coin: '../BTC' })).toBeNull();
    });
});

describe('perpsDexOf', () => {
    it('returns the builder dex prefix only', () => {
        expect(perpsDexOf('BTC')).toBeUndefined();
        expect(perpsDexOf('xyz:TSLA')).toBe('xyz');
    });
});

describe('parsePerpsMarket', () => {
    it('maps the asset context of the requested coin', () => {
        const data = parsePerpsMarket(MAIN_DEX, 'BTC', SITE);
        expect(data).toMatchObject({
            coin: 'BTC',
            name: 'BTC',
            dex: undefined,
            icon: 'https://app.hyperliquid.xyz/coins/BTC.svg',
            maxLeverage: 40,
            markPriceUsd: 84000,
            volume24hUsd: 1_500_000_000,
            href: 'https://firefly.social/perpetuals/BTC',
        });
        expect(data?.changePercent24h).toBeCloseTo(5);
        expect(data?.fundingPercent).toBeCloseTo(0.00125);
        expect(data?.openInterestUsd).toBeCloseTo(100.5 * 84000);
    });

    it('strips the dex prefix from the display name and encodes the link', () => {
        const raw = [{ universe: [{ name: 'xyz:TSLA', maxLeverage: 10 }] }, [{ markPx: '250', prevDayPx: '250' }]];
        expect(parsePerpsMarket(raw, 'xyz:TSLA', SITE)).toMatchObject({
            name: 'TSLA',
            dex: 'xyz',
            changePercent24h: 0,
            href: 'https://firefly.social/perpetuals/xyz%3ATSLA',
        });
    });

    it('returns null for an unknown or delisted coin, or a malformed body', () => {
        expect(parsePerpsMarket(MAIN_DEX, 'DOGE', SITE)).toBeNull();
        expect(parsePerpsMarket(MAIN_DEX, 'MATIC', SITE)).toBeNull();
        expect(parsePerpsMarket({}, 'BTC', SITE)).toBeNull();
        expect(parsePerpsMarket([{ universe: [] }], 'BTC', SITE)).toBeNull();
    });
});
