import { NetworkType } from '@dimensiondev/enums';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { resolveDebankChain } from '@dimensiondev/web3/chains/resolveDebankChain';

import type { SwapToken } from '#/providers/swap/types.js';
import type { Token } from '#/providers/types/Transfer.js';

/** A swap-universe search result as a Send row (the perps global token search). */
export function swapTokenToSendToken(token: SwapToken): Token {
    return {
        chainId: token.chainId,
        balance: token.balance ?? '0',
        usdValue: token.usdValue ?? 0,
        chain: resolveDebankChain(token.chainId)?.id ?? '',
        networkType: isSolanaChain(token.chainId) ? NetworkType.Solana : NetworkType.Ethereum,
        custom: false,
        amount: Number(token.balance ?? 0),
        decimals: token.decimals,
        displaySymbol: token.symbol,
        id: token.address,
        isCore: false,
        isVerified: true,
        isWallet: false,
        logoUrl: token.logoURI ?? '',
        name: token.name,
        optimizedSymbol: token.symbol,
        price: token.price ?? 0,
        price24hChange: 0,
        protocolId: '',
        rawAmount: '0',
        rawAmountHexStr: '0x0',
        symbol: token.symbol,
        timeAt: 0,
    };
}

function sendTokenIdentity(token: Pick<Token, 'chainId' | 'id'>) {
    return `${token.chainId}-${String(token.id).toLowerCase()}`;
}

/** Search results below the whitelist recommendations, deduped by chain and address. */
export function mergeSendTokenSearch(recommended: Token[], found: Token[]): Token[] {
    const seen = new Set(recommended.map(sendTokenIdentity));
    return [...recommended, ...found.filter((token) => !seen.has(sendTokenIdentity(token)))];
}
