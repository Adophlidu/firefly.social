import { describe, expect, it } from 'vitest';

import { formatTokenAmount, parseSwapDetail, parseTransactionCardPayload } from '#/transactionCardData.js';

const SITE = 'https://firefly.social';
const HASH = '0x5eee8b6e11e9aca63f45c3703a8294b5993930d65f47aaa9669777c28d969f1b';

describe('parseTransactionCardPayload', () => {
    it('accepts chain_id + a 0x tx hash', () => {
        expect(parseTransactionCardPayload({ chain_id: 1, hash: HASH })).toEqual({ chainId: 1, hash: HASH });
    });

    it('rejects a bad chain id or hash', () => {
        expect(parseTransactionCardPayload({ chain_id: 0, hash: HASH })).toBeNull();
        expect(parseTransactionCardPayload({ chain_id: 1, hash: '0xdead' })).toBeNull();
        expect(parseTransactionCardPayload({ hash: HASH })).toBeNull();
        expect(parseTransactionCardPayload({ chain_id: 1 })).toBeNull();
    });
});

describe('formatTokenAmount', () => {
    it('is magnitude-aware and trims trailing zeros', () => {
        expect(formatTokenAmount('1276.306186484')).toBe('1,276.31');
        expect(formatTokenAmount('0.010000000')).toBe('0.01');
        expect(formatTokenAmount('0.00000123')).toBe('0.00000123');
        expect(formatTokenAmount('0')).toBe('0');
        expect(formatTokenAmount('nope')).toBe('0');
    });
});

describe('parseSwapDetail', () => {
    it('maps swap/detail (data[0]) onto the compact card shape', () => {
        const raw = {
            data: [
                {
                    hash: HASH,
                    chain_id: 1,
                    dex_name: 'Uniswap',
                    dex_logo: 'https://media.firefly.land/swap/Uniswap.png',
                    timestamp: '1783868075',
                    tx_status: 'success',
                    type: 'buy',
                    from_token: {
                        symbol: 'eth',
                        name: 'Ethereum',
                        amount_num: '0.010000000',
                        amount_usd: '24.0238',
                        logo: 'https://img/eth.png',
                    },
                    to_token: {
                        symbol: 'AZTEC',
                        amount_num: '1276.306186484',
                        amount_usd: '16.21',
                        logo: 'https://img/aztec.png',
                    },
                },
            ],
        };
        expect(parseSwapDetail(raw, 1, HASH, SITE)).toEqual({
            fromToken: { symbol: 'ETH', logo: 'https://img/eth.png', amount: '0.01', amountUsd: 24.0238 },
            toToken: { symbol: 'AZTEC', logo: 'https://img/aztec.png', amount: '1,276.31', amountUsd: 16.21 },
            dexName: 'Uniswap',
            dexLogo: 'https://media.firefly.land/swap/Uniswap.png',
            timestamp: 1783868075 * 1000,
            status: 'success',
            href: `https://firefly.social/tx/1/${HASH}`,
        });
    });

    it('marks a reverted tx failed and tolerates a missing dex / logo', () => {
        const card = parseSwapDetail(
            {
                data: [
                    {
                        tx_status: 'reverted',
                        from_token: { symbol: 'USDC', amount_num: '100' },
                        to_token: { symbol: 'DAI', amount_num: '99.8' },
                    },
                ],
            },
            8453,
            HASH,
            SITE,
        )!;
        expect(card.status).toBe('failed');
        expect(card.dexName).toBeUndefined();
        expect(card.fromToken).toEqual({ symbol: 'USDC', logo: undefined, amount: '100', amountUsd: undefined });
    });

    it('returns null when a token leg is missing', () => {
        expect(
            parseSwapDetail(
                { data: [{ from_token: { symbol: 'ETH', amount_num: '1' }, to_token: null }] },
                1,
                HASH,
                SITE,
            ),
        ).toBeNull();
        expect(parseSwapDetail({ data: [] }, 1, HASH, SITE)).toBeNull();
    });
});
