import { isNativeTokenAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import urlcat from 'urlcat';

/**
 * Host token page path for an owned token. Contract tokens link to
 * `/token/dex/:chainId/:address`, because a symbol is ambiguous across chains
 * and may not resolve at all. Native tokens keep the legacy symbol route: the
 * Solana zero address resolves to WSOL on the dex route.
 */
export function getTokenPagePath(token: { symbol: string; chainId: number; address?: string }) {
    if (token.address && !isNativeTokenAddress(token.address)) {
        return urlcat('/token/dex/:chainId/:address', { chainId: token.chainId, address: token.address });
    }
    return urlcat(`/token/${token.symbol}`, { chainId: token.chainId });
}
