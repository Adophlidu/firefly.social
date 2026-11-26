import { describe, expect, it } from 'vitest';

import {
    filterWhitelistDepositChains,
    getWhitelistDepositPolicy,
    isWhitelistDepositAccount,
} from '#/helpers/deposit/depositAccounts.js';
import { aggregateDepositTokens } from '#/helpers/deposit/depositSupportedTokens.js';
import type { DepositAllSupportedTokensChain } from '#/providers/types/Firefly.js';

const CHAINS: DepositAllSupportedTokensChain[] = [
    {
        chain_id: 8453,
        chain_name: 'Base',
        chain_type: 'evm',
        min_checkout_usd: 3,
        tokens: [{ token_address: '0xUSDC', token_symbol: 'USDC', token_name: 'USD Coin' }],
    },
    {
        chain_id: 101,
        chain_name: 'Solana',
        chain_type: 'svm',
        min_checkout_usd: 3,
        tokens: [{ token_address: 'solUSDC', token_symbol: 'USDC', token_name: 'USD Coin' }],
    },
    {
        chain_id: 734,
        chain_name: 'Tron',
        chain_type: 'tron',
        min_checkout_usd: 3,
        tokens: [{ token_address: 'tronUSDT', token_symbol: 'USDT', token_name: 'Tether USD' }],
    },
];

describe('isWhitelistDepositAccount', () => {
    it('predictions/perps run the whitelist flow; tokens does not', () => {
        expect(isWhitelistDepositAccount('predictions')).toBe(true);
        expect(isWhitelistDepositAccount('perps')).toBe(true);
        expect(isWhitelistDepositAccount('tokens')).toBe(false);
    });
});

describe('getWhitelistDepositPolicy', () => {
    it('predictions covers every family with the chain-level minimum ($3 fallback)', () => {
        const policy = getWhitelistDepositPolicy('predictions');
        expect(policy?.chainTypes).toEqual(['evm', 'svm', 'tron']);
        expect(policy?.minUsd({ ...CHAINS[0], min_checkout_usd: 5 })).toBe(5);
        expect(policy?.minUsd(CHAINS[0])).toBe(3);
        expect(policy?.minUsd(null)).toBe(3);
    });

    it('perps covers evm+svm (the Privy wallet has no Tron address) with a $1 minimum', () => {
        const policy = getWhitelistDepositPolicy('perps');
        expect(policy?.chainTypes).toEqual(['evm', 'svm']);
        expect(policy?.minUsd(CHAINS[0])).toBe(1);
        expect(policy?.minUsd(null)).toBe(1);
    });

    it('tokens has no whitelist policy', () => {
        expect(getWhitelistDepositPolicy('tokens')).toBeNull();
    });
});

describe('filterWhitelistDepositChains', () => {
    it('perps drops tron', () => {
        expect(filterWhitelistDepositChains('perps', CHAINS).map((chain) => chain.chain_type)).toEqual(['evm', 'svm']);
    });

    it('predictions keeps every family', () => {
        expect(filterWhitelistDepositChains('predictions', CHAINS)).toHaveLength(3);
    });

    it('filtering before aggregation drops tron-only token groups for perps', () => {
        const rows = aggregateDepositTokens(filterWhitelistDepositChains('perps', CHAINS));
        expect(rows.map((row) => row.token_symbol)).toEqual(['USDC']);
        // The same token on [evm, tron] survives for perps as an evm-only row.
        const mixed: DepositAllSupportedTokensChain[] = [
            CHAINS[0],
            { ...CHAINS[2], tokens: [{ token_address: 'tronUSDC', token_symbol: 'USDC' }] },
        ];
        const perpsRows = aggregateDepositTokens(filterWhitelistDepositChains('perps', mixed));
        expect(perpsRows).toHaveLength(1);
        expect(perpsRows[0].chain_ids).toEqual([8453]);
    });
});
