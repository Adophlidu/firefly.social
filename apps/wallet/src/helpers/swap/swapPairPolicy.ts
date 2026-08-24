import { isSameSolanaChainId, isSolanaChain, normalizeSolChainId } from '@dimensiondev/web3/chains';
import { isNativeTokenAddress } from '@dimensiondev/web3/utils';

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

export function resolveTokenSelectorLockedChainId(
    currentToken: StockAwareSwapToken | null,
    oppositeToken: StockAwareSwapToken | null,
    supportedChains: ReadonlyArray<{ chainId: number }>,
): number | null {
    const stockToken = oppositeToken?.isStockToken ? oppositeToken : currentToken?.isStockToken ? currentToken : null;
    if (!stockToken) return null;

    return (
        supportedChains.find((chain) => isSameSwapChain(chain.chainId, stockToken.chainId))?.chainId ??
        stockToken.chainId
    );
}

export function filterChainsForLockedNetwork<T extends { chainId: number }>(
    chains: readonly T[],
    lockedChainId: number | null,
): T[] {
    return lockedChainId === null
        ? [...chains]
        : chains.filter((chain) => isSameSwapChain(chain.chainId, lockedChainId));
}

export type SwapRoute = 'aggregator' | 'cross-chain' | 'stock' | 'unsupported-stock';

export function resolveSwapRoute(
    fromToken: StockAwareSwapToken | null,
    toToken: StockAwareSwapToken | null,
): SwapRoute {
    if (isStockPairNetworkMismatch(fromToken, toToken)) return 'unsupported-stock';
    if (isStockSwap(fromToken, toToken)) return 'stock';
    if (!fromToken || !toToken) return 'aggregator';
    if (!isSameSwapChain(fromToken.chainId, toToken.chainId) || !isSolanaChain(fromToken.chainId)) {
        return 'cross-chain';
    }
    return 'aggregator';
}
