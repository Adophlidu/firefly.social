import { useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useMemo } from 'react';

import { isSameSwapToken } from '#/helpers/swap/swapPairPolicy.js';
import { useRwaTokenByIdentity } from '#/hooks/swap/useRwaTokens.js';
import { useSwapTokenDetail } from '#/hooks/swap/useSwapTokenDetail.js';
import { type DefaultSwapTokenPair, getDefaultSwapToken } from '#/providers/swap/defaultTokens.js';
import type { SwapToken } from '#/providers/swap/types.js';
import {
    fromAddressAtom,
    fromChainIdAtom,
    fromStockTokenAtom,
    fromTokenKindAtom,
    setFromTokenAtom,
    setToTokenAtom,
    type SwapTokenKind,
    toAddressAtom,
    toChainIdAtom,
    toStockTokenAtom,
    toTokenKindAtom,
} from '#/store/swap/swapState.js';

// Create a minimal SwapToken from default config when API tokens aren't available yet
function createFallbackToken(defaults: DefaultSwapTokenPair, side: 'first' | 'second'): SwapToken {
    const token = defaults[side];
    return {
        address: token.contractAddress,
        symbol: token.symbol,
        name: token.symbol,
        decimals: token.decimals,
        chainId: defaults.chainId,
    };
}

// Find a default token that matches the given address
function findDefaultFallback(defaults: DefaultSwapTokenPair | undefined, address: string): SwapToken | null {
    if (!defaults) return null;
    if (
        isSameSwapToken(
            { chainId: defaults.chainId, address },
            { chainId: defaults.chainId, address: defaults.first.contractAddress },
        )
    ) {
        return createFallbackToken(defaults, 'first');
    }
    if (
        isSameSwapToken(
            { chainId: defaults.chainId, address },
            { chainId: defaults.chainId, address: defaults.second.contractAddress },
        )
    ) {
        return createFallbackToken(defaults, 'second');
    }
    return null;
}

function mergeStockTokenDetail(
    stockToken: SwapToken | null,
    tokenDetail: SwapToken | null | undefined,
    address: string,
    chainId: number,
) {
    if (!stockToken || !isSameSwapToken(stockToken, { address, chainId })) return tokenDetail ?? null;
    if (!tokenDetail) return stockToken;

    return {
        ...tokenDetail,
        ...stockToken,
        decimals: tokenDetail.decimals,
        logoURI: stockToken.logoURI ?? tokenDetail.logoURI,
    };
}

export interface ResolvedSwapTokens {
    fromToken: SwapToken | null;
    toToken: SwapToken | null;
    resolvedFromChain: number;
    resolvedToChain: number;
    fromTokenKind: SwapTokenKind;
    toTokenKind: SwapTokenKind;
    areTokenKindsResolved: boolean;
}

export function useResolvedSwapTokens(): ResolvedSwapTokens {
    const fromAddress = useAtomValue(fromAddressAtom);
    const toAddress = useAtomValue(toAddressAtom);
    const fromChainId = useAtomValue(fromChainIdAtom);
    const toChainId = useAtomValue(toChainIdAtom);
    const fromStockToken = useAtomValue(fromStockTokenAtom);
    const toStockToken = useAtomValue(toStockTokenAtom);
    const fromTokenKind = useAtomValue(fromTokenKindAtom);
    const toTokenKind = useAtomValue(toTokenKindAtom);
    const setFromToken = useSetAtom(setFromTokenAtom);
    const setToToken = useSetAtom(setToTokenAtom);
    const setFromTokenKind = useSetAtom(fromTokenKindAtom);
    const setToTokenKind = useSetAtom(toTokenKindAtom);

    const resolvedFromChain = fromChainId ?? 1;
    const resolvedToChain = toChainId ?? 1; // Default to Ethereum, independent of fromChain
    const fromDefaults = getDefaultSwapToken(resolvedFromChain);
    const toDefaults = getDefaultSwapToken(resolvedToChain);
    const resolvedFromAddress = fromAddress ?? fromDefaults?.first.contractAddress;
    const resolvedToAddress = toAddress ?? toDefaults?.second.contractAddress;

    const { data: fromTokenDetail } = useSwapTokenDetail({ address: resolvedFromAddress, chainId: resolvedFromChain });
    const { data: toTokenDetail } = useSwapTokenDetail({ address: resolvedToAddress, chainId: resolvedToChain });
    const fromRwaIdentity = useRwaTokenByIdentity({
        address: resolvedFromAddress,
        chainId: resolvedFromChain,
        enabled: fromTokenKind === 'unknown',
    });
    const toRwaIdentity = useRwaTokenByIdentity({
        address: resolvedToAddress,
        chainId: resolvedToChain,
        enabled: toTokenKind === 'unknown',
    });

    useEffect(() => {
        if (fromTokenKind !== 'unknown' || !fromRwaIdentity.isSuccess) return;
        if (fromRwaIdentity.data) {
            const token = fromRwaIdentity.data;
            setFromToken({ address: token.address, chainId: token.chainId, token });
        } else {
            setFromTokenKind('crypto');
        }
    }, [fromRwaIdentity.data, fromRwaIdentity.isSuccess, fromTokenKind, setFromToken, setFromTokenKind]);

    useEffect(() => {
        if (toTokenKind !== 'unknown' || !toRwaIdentity.isSuccess) return;
        if (toRwaIdentity.data) {
            const token = toRwaIdentity.data;
            setToToken({ address: token.address, chainId: token.chainId, token });
        } else {
            setToTokenKind('crypto');
        }
    }, [setToToken, setToTokenKind, toRwaIdentity.data, toRwaIdentity.isSuccess, toTokenKind]);

    const fromToken = useMemo(() => {
        if (!resolvedFromAddress) return null;
        const resolvedDetail = fromTokenDetail ?? findDefaultFallback(fromDefaults, resolvedFromAddress);
        return mergeStockTokenDetail(
            fromStockToken ?? fromRwaIdentity.data ?? null,
            resolvedDetail,
            resolvedFromAddress,
            resolvedFromChain,
        );
    }, [fromDefaults, fromRwaIdentity.data, fromStockToken, fromTokenDetail, resolvedFromAddress, resolvedFromChain]);

    const toToken = useMemo(() => {
        if (!resolvedToAddress) return null;
        const resolvedDetail = toTokenDetail ?? findDefaultFallback(toDefaults, resolvedToAddress);
        return mergeStockTokenDetail(
            toStockToken ?? toRwaIdentity.data ?? null,
            resolvedDetail,
            resolvedToAddress,
            resolvedToChain,
        );
    }, [resolvedToAddress, resolvedToChain, toDefaults, toRwaIdentity.data, toStockToken, toTokenDetail]);

    return {
        fromToken,
        toToken,
        resolvedFromChain,
        resolvedToChain,
        fromTokenKind,
        toTokenKind,
        areTokenKindsResolved: fromTokenKind !== 'unknown' && toTokenKind !== 'unknown',
    };
}
