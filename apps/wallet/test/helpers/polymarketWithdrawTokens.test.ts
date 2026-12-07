import { describe, expect, it } from 'vitest';

import { excludeNonWalletWithdrawTokens, flattenWithdrawTokenGroups } from '#/helpers/polymarketWithdrawTokens.js';
import type { WithdrawSupportedToken } from '#/providers/types/Firefly.js';

function token(chainId: number, address: string): WithdrawSupportedToken {
    return {
        chain_id: chainId,
        chain_name: String(chainId),
        token_address: address,
        token_symbol: 'USDC',
        token_name: 'USDC',
        min_checkout_usd: 2,
        token_icon: '',
        token_decimals: 6,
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
