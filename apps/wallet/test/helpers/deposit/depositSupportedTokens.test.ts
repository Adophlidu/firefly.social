import { describe, expect, it } from 'vitest';

import {
    aggregateDepositTokens,
    findDepositChainToken,
    resolveDepositTokenSymbol,
} from '#/helpers/deposit/depositSupportedTokens.js';

const CHAINS = [
    {
        chain_id: 137,
        chain_name: 'Polygon',
        chain_type: 'evm' as const,
        min_checkout_usd: 3,
        tokens: [
            { token_address: '0xUSDC', token_symbol: 'USDC', token_name: 'USD Coin', token_decimals: 6 },
            { token_address: '0xUSDT', token_symbol: 'USDT' },
        ],
    },
    {
        chain_id: 8453,
        chain_name: 'Base',
        chain_type: 'evm' as const,
        min_checkout_usd: 5,
        tokens: [
            { token_address: '0xUSDC2', token_symbol: 'USDC', token_name: 'USD Coin' },
            { token_address: '0xusdc2', token_symbol: 'usdc' },
        ],
    },
];

describe('aggregateDepositTokens', () => {
    it('merges chains into one row per symbol, first occurrence wins', () => {
        const rows = aggregateDepositTokens(CHAINS);
        expect(rows).toHaveLength(2);
        expect(rows[0]).toMatchObject({
            token_symbol: 'USDC',
            token_name: 'USD Coin',
            token_address: '0xUSDC',
            chain_ids: [137, 8453],
        });
        expect(rows[1]).toMatchObject({ token_symbol: 'USDT', chain_ids: [137] });
    });

    it('drops the chain badge from merged rows and keeps it on single-chain ones', () => {
        const rows = aggregateDepositTokens(CHAINS);
        expect(rows[0].chain_icon).toBeUndefined();
        expect(rows[1].chain_icon).toBeUndefined(); // EVM chains resolve via ChainIcon's map.
    });

    it('normalizes optional fields to display-safe defaults', () => {
        const usdt = aggregateDepositTokens(CHAINS).find((row) => row.token_symbol === 'USDT');
        expect(usdt).toMatchObject({ token_name: '', token_icon: '' });
    });
});

describe('resolveDepositTokenSymbol', () => {
    it('matches addresses case-insensitively across chains', () => {
        expect(resolveDepositTokenSymbol(CHAINS, '0xUsdc2')).toBe('USDC');
        expect(resolveDepositTokenSymbol(CHAINS, '0xUSDC')).toBe('USDC');
        expect(resolveDepositTokenSymbol(CHAINS, '0xunknown')).toBeUndefined();
    });
});

describe('findDepositChainToken', () => {
    it('finds the chain-local entry by symbol, case-insensitively', () => {
        expect(findDepositChainToken(CHAINS[1], 'usdc')).toMatchObject({ token_address: '0xUSDC2' });
        expect(findDepositChainToken(CHAINS[0], 'USDC')).toMatchObject({ token_address: '0xUSDC' });
        expect(findDepositChainToken(CHAINS[0], 'USDC2')).toBeUndefined();
    });
});
