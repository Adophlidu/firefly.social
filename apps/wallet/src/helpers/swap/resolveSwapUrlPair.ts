import { isNativeTokenAddress } from '@dimensiondev/web3/utils/isZeroAddress';

import { type DefaultSwapTokenPair, getDefaultSwapToken } from '#/providers/swap/defaultTokens.js';
import type { SwapToken } from '#/providers/swap/types.js';

export interface SwapPairSearch {
    chain?: string;
    toChain?: string;
    from?: string;
    to?: string;
}

interface HydratedSwapToken {
    address: string;
    chainId: number;
    token?: SwapToken;
}

export interface HydratedSwapPair {
    from: HydratedSwapToken;
    to: HydratedSwapToken;
}

function createDefaultToken(pair: DefaultSwapTokenPair, side: 'first' | 'second'): SwapToken {
    const token = pair[side];
    return {
        address: token.contractAddress,
        symbol: token.symbol,
        name: token.symbol,
        decimals: token.decimals,
        chainId: pair.chainId,
    };
}

function resolveToken(chainId: number, address: string | undefined, defaultSide: 'first' | 'second') {
    if (address) {
        // Deep links may record the native token as its wrapped form (e.g. OKX reports SOL as So1111...12);
        // map any native-family address onto the chain's canonical native token so balances match.
        if (isNativeTokenAddress(address)) {
            const nativeAddress = getDefaultSwapToken(chainId)?.first.contractAddress;
            if (nativeAddress) return { address: nativeAddress, chainId };
        }
        return { address, chainId };
    }
    const defaults = getDefaultSwapToken(chainId);
    if (!defaults) return null;
    const token = createDefaultToken(defaults, defaultSide);
    return { address: token.address, chainId, token };
}

export function resolveSwapUrlPair(search: SwapPairSearch): HydratedSwapPair | null {
    const fromChainId = search.chain ? Number.parseInt(search.chain, 10) : NaN;
    const toChainRaw = search.toChain || search.chain;
    const toChainId = toChainRaw ? Number.parseInt(toChainRaw, 10) : NaN;
    if (Number.isNaN(fromChainId) || Number.isNaN(toChainId)) return null;

    let from = resolveToken(fromChainId, search.from, 'first');
    const to = resolveToken(toChainId, search.to, 'second');
    if (!from || !to) return null;

    if (search.to && !search.from && isNativeTokenAddress(search.to)) {
        const defaults = getDefaultSwapToken(fromChainId);
        if (!defaults) return null;
        const token = createDefaultToken(defaults, 'second');
        from = { address: token.address, chainId: fromChainId, token };
    }

    return { from, to };
}
