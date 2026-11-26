'use client';

import BigNumber from 'bignumber.js';
import { useMemo } from 'react';

import type { Ltp1ResolvedTokenAsset } from '#/helpers/ltp1/assets.js';
import type { Ltp1TokenPosition } from '#/helpers/takes/fireflyPosition.js';
import { useBalanceOf } from '#/hooks/useBalanceOf.js';
import { usePrivyAddresses } from '#/hooks/usePrivyAddresses.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

/**
 * Resolve the current user's holding of the page's token — attached to a
 * published token comment so its position pill renders.
 *
 * The balance is read on-chain for the Firefly embedded wallet (the FF wallet
 * that also publishes the comment) against the page's LTP-1 asset resolution
 * (no trending-contracts fallback — a wrong contract would snapshot a wrong
 * balance): native `slip44` assets read the chain balance, `erc20` contracts
 * read the token balance, and non-EVM assets (Solana) snapshot nothing — the
 * badge is EVM-only for now. The dollar value is balance × the page token's
 * price, snapshotted at comment time. Pre-fetched, not on-click, so composing
 * stays instant. Returns null (no pill) without a wallet, a resolvable asset,
 * or a price.
 */
export function useTokenReplyPosition(token: CoinGeckoToken, asset: Ltp1ResolvedTokenAsset): Ltp1TokenPosition | null {
    const { evm } = usePrivyAddresses();
    const price = token.price;
    const isEvm = asset.network.startsWith('eip155:');
    const evmChainId = isEvm ? Number(asset.network.slice('eip155:'.length)) : 0;
    // `erc20:` assets read the token contract; natives (`slip44`) read the chain balance.
    const contractAddress =
        asset.standard === 'erc20' ? asset.assetId.slice(asset.assetId.indexOf('/erc20:') + 7) : undefined;
    const enabled = !!evm && isEvm && typeof price === 'number' && price > 0;

    const balanceQuery = useBalanceOf(evmChainId, evm ?? '', contractAddress, enabled);

    return useMemo(() => {
        if (!enabled || !token.symbol || !balanceQuery.data || typeof price !== 'number') return null;

        // Both the native and ERC20 results carry raw `value` + `decimals`.
        const data = balanceQuery.data;
        const amount = new BigNumber(data.value.toString()).div(new BigNumber(10).pow(data.decimals));
        const usdValue = amount.times(price);
        if (!usdValue.isFinite()) return null;

        return {
            schema: 1,
            kind: 'token',
            symbol: token.symbol,
            amount: amount.toNumber(),
            usdValue: usdValue.toNumber(),
        };
    }, [balanceQuery.data, enabled, price, token.symbol]);
}
