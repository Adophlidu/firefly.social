import { describe, expect, it } from 'vitest';

import {
    excludeNonWalletWithdrawTokens,
    filterWithdrawTokenGroups,
    flattenWithdrawTokenGroups,
    formatMinCheckoutUsd,
    normalizeWithdrawTokenGroups,
} from '#/helpers/polymarketWithdrawTokens.js';
import type { WithdrawSupportedToken } from '#/providers/types/Firefly.js';

function token(
    chainId: number,
    address: string,
    overrides: Partial<WithdrawSupportedToken> = {},
): WithdrawSupportedToken {
    return {
        chain_id: chainId,
        chain_name: String(chainId),
        token_address: address,
        token_symbol: 'USDC',
        token_name: 'USDC',
        min_checkout_usd: 2,
        token_icon: '',
        token_decimals: 6,
        ...overrides,
    };
}

describe('flattenWithdrawTokenGroups', () => {
    it('keeps the asset order and fills the name and a missing icon from the group', () => {
        const ethereum = { ...token(1, '0xa'), token_icon: 'network.png' };
        const polygon = token(137, '0xb');
        const robinhood = { ...token(4663, '0xc'), token_symbol: 'USDG' };

        expect(
            flattenWithdrawTokenGroups([
                { token_name: 'USD Coin', token_icon: 'usdc.png', networks: [ethereum, polygon] },
                { token_name: 'Global Dollar', token_icon: 'usdg.png', networks: [robinhood] },
            ]),
        ).toEqual([
            { ...ethereum, token_name: 'USD Coin', token_icon: 'network.png' },
            { ...polygon, token_name: 'USD Coin', token_icon: 'usdc.png' },
            { ...robinhood, token_name: 'Global Dollar', token_icon: 'usdg.png' },
        ]);
    });
});

describe('excludeNonWalletWithdrawTokens', () => {
    it('drops Hypercore Perps USDC and keeps wallet chains', () => {
        const polygon = token(137, '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359');
        const solana = token(101, 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
        const hypercore = token(1337, '0x00000000000000000000000000000000');

        expect(excludeNonWalletWithdrawTokens([polygon, hypercore, solana])).toEqual([polygon, solana]);
    });

    it('matches a chain id sent as a string', () => {
        const hypercore = {
            ...token(1337, '0x00000000000000000000000000000000'),
            chain_id: '1337' as unknown as number,
        };

        expect(excludeNonWalletWithdrawTokens([hypercore])).toEqual([]);
    });
});

describe('normalizeWithdrawTokenGroups', () => {
    it('preserves backend order, drops Hypercore, deduplicates chains, and keeps distinct keys for duplicate group_keys', () => {
        const groups = normalizeWithdrawTokenGroups([
            {
                group_key: 'USDC',
                token_symbol: 'USDC',
                token_name: 'USD Coin',
                token_icon: 'usdc.png',
                networks: [
                    token(1, '0xa0b8', { chain_name: 'Ethereum', min_checkout_usd: 10 }),
                    token(1337, '0xhl', { chain_name: 'Hyperliquid', min_checkout_usd: 1 }),
                    token(1, '0xa0b8-dup', { chain_name: 'Ethereum', min_checkout_usd: 10 }),
                    token(101, 'EPjF', { chain_name: 'Solana', min_checkout_usd: 3 }),
                ],
            },
            {
                group_key: 'hl-only',
                token_symbol: 'USDC',
                token_name: 'Hypercore Only',
                token_icon: '',
                networks: [token(1337, '0xhl')],
            },
            {
                group_key: 'cbbtc',
                token_symbol: 'cbBTC',
                token_name: 'Coinbase Wrapped BTC',
                token_icon: 'cbbtc.png',
                networks: [token(1, '0xcbb7', { token_symbol: 'cbBTC', min_checkout_usd: 10 })],
            },
            {
                group_key: 'cbbtc',
                token_symbol: 'cbBTC',
                token_name: 'Coinbase Wrapped BTC',
                token_icon: 'cbbtc.png',
                networks: [token(8453, '0xcbb7', { token_symbol: 'cbBTC', min_checkout_usd: 3 })],
            },
        ]);

        expect(groups).toHaveLength(3);
        expect(groups[0].networks.map((network) => network.chain_id)).toEqual([1, 101]);
        expect(groups[1].key).not.toBe(groups[2].key);
        expect(groups[1].networks[0].min_checkout_usd).toBe(10);
        expect(groups[2].networks[0].min_checkout_usd).toBe(3);
    });
});

describe('filterWithdrawTokenGroups', () => {
    const groups = normalizeWithdrawTokenGroups([
        {
            group_key: 'USDC',
            token_symbol: 'USDC',
            token_name: 'USD Coin',
            token_icon: '',
            networks: [token(101, 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')],
        },
        {
            group_key: 'USDG',
            token_symbol: 'USDG',
            token_name: 'Global Dollar',
            token_icon: '',
            networks: [token(4663, '0x5fc5360d', { token_symbol: 'USDG', min_checkout_usd: 3 })],
        },
    ]);

    it('matches by symbol, name, and contract address case-insensitively', () => {
        expect(filterWithdrawTokenGroups(groups, '  ')).toHaveLength(2);
        expect(filterWithdrawTokenGroups(groups, 'global')).toHaveLength(1);
        expect(filterWithdrawTokenGroups(groups, 'usdg')[0].tokenSymbol).toBe('USDG');
        expect(filterWithdrawTokenGroups(groups, 'epjfwdd5')[0].tokenSymbol).toBe('USDC');
        expect(filterWithdrawTokenGroups(groups, '0x5FC5')[0].tokenSymbol).toBe('USDG');
        expect(filterWithdrawTokenGroups(groups, 'nonexistent')).toHaveLength(0);
    });
});

describe('formatMinCheckoutUsd', () => {
    it('formats positive minimums without trailing zero decimals and hides zero/invalid values', () => {
        expect(formatMinCheckoutUsd(3)).toBe('$3');
        expect(formatMinCheckoutUsd(10)).toBe('$10');
        expect(formatMinCheckoutUsd(2.5)).toBe('$2.5');
        expect(formatMinCheckoutUsd(0)).toBeNull();
        expect(formatMinCheckoutUsd(-1)).toBeNull();
        expect(formatMinCheckoutUsd(Number.NaN)).toBeNull();
    });
});
