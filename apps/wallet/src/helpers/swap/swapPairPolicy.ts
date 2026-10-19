import { isSameSolanaChainId } from '@dimensiondev/web3/chains/isSameSolanaChainId';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { normalizeSolChainId } from '@dimensiondev/web3/chains/normalizeSolChainId';
import { isNativeTokenAddress } from '@dimensiondev/web3/utils/isZeroAddress';

export interface SwapTokenIdentity {
    address: string;
    chainId: number;
}

export interface StockAwareSwapToken extends SwapTokenIdentity {
    isStockToken?: boolean;
}

export function isSameSwapChain(firstChainId: number | null | undefined, secondChainId: number | null | undefined) {
    if (!firstChainId || !secondChainId) return false;
    return firstChainId === secondChainId || isSameSolanaChainId(firstChainId, secondChainId);
}

export function normalizeSwapTokenAddress(chainId: number, address: string) {
    const trimmedAddress = address.trim();
    return isSolanaChain(chainId) ? trimmedAddress : trimmedAddress.toLowerCase();
}

export function createSwapTokenIdentityKey(token: SwapTokenIdentity) {
    return `${normalizeSolChainId(token.chainId)}:${normalizeSwapTokenAddress(token.chainId, token.address)}`;
}

export function isSameSwapToken(first: SwapTokenIdentity, second: SwapTokenIdentity) {
    if (!isSameSwapChain(first.chainId, second.chainId)) return false;
    if (isNativeTokenAddress(first.address) && isNativeTokenAddress(second.address)) return true;
    return (
        normalizeSwapTokenAddress(first.chainId, first.address) ===
        normalizeSwapTokenAddress(second.chainId, second.address)
    );
}

export function isStockSwap(fromToken: StockAwareSwapToken | null, toToken: StockAwareSwapToken | null) {
    return fromToken?.isStockToken === true || toToken?.isStockToken === true;
}

export function isStockPairNetworkMismatch(fromToken: StockAwareSwapToken | null, toToken: StockAwareSwapToken | null) {
    return isStockSwap(fromToken, toToken) && !isSameSwapChain(fromToken?.chainId, toToken?.chainId);
}
