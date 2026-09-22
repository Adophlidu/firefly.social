import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { normalizeSolChainId } from '@dimensiondev/web3/chains/normalizeSolChainId';
import { ETH_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';
import { isValidAddress } from '@dimensiondev/web3/utils/isValidAddress';
import { sortBy } from 'lodash-es';

import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';
import type { HiddenTokenSubmitItem } from '#/providers/types/TokenHolder.js';
import type { Contract } from '#/providers/types/Trending.js';

/** Chains the `/v1/token/holder` endpoint supports (mirrors the backend allow-list). */
export const TOKEN_HOLDER_SUPPORTED_CHAINS = [1, 137, 56, 42161, 10, 8453, 101] as const;

export function isTokenHolderSupportedChain(chainId: number): boolean {
    return (TOKEN_HOLDER_SUPPORTED_CHAINS as readonly number[]).includes(chainId);
}

export interface TokenHoldersTarget {
    chainId: number;
    address: string;
}

export interface TokenHoldersTargetInput {
    token?: Pick<CoinGeckoToken, 'id' | 'chainId' | 'address' | 'platform_info'> | null;
    chainId?: number;
    address?: string;
    /** Trending contracts — the right-side Contract Address source; fallback for tokens whose own fields can't resolve a target (cex coins). */
    contracts?: ReadonlyArray<Pick<Contract, 'chainId' | 'address'>> | null;
}

function isValidHoldersContract(chainId: number | undefined, address: string | undefined): boolean {
    if (!chainId || !address) return false;
    if (address.toLowerCase() === ETH_NATIVE_TOKEN_ADDRESS) return false;
    return isTokenHolderSupportedChain(chainId);
}

/**
 * Resolve the `{chainId, address}` the holders endpoint should be queried with.
 * Explicit params win over the token's own fields; the ETH native placeholder
 * (`0xeee…`) and unsupported chains resolve to `null` (no Holders tab). When
 * neither the params nor the token's fields resolve a supported pair (cex coins
 * carry no chainId of their own), fall back to the trending contracts — the
 * same list the right-side Contract Address info renders.
 */
export function resolveTokenHoldersTarget({
    token,
    chainId,
    address,
    contracts,
}: TokenHoldersTargetInput): TokenHoldersTarget | null {
    const resolvedChainId = chainId ?? token?.chainId;
    const resolvedAddress = address ?? token?.address;
    if (resolvedChainId && resolvedAddress && isValidHoldersContract(resolvedChainId, resolvedAddress)) {
        return { chainId: resolvedChainId, address: resolvedAddress };
    }

    // Valid addresses first (mirrors the sidebar's contract ordering), then the
    // contract on the explicitly requested chain, else the first holder-supported one.
    const sorted = sortBy(contracts ?? [], (x) => (isValidAddress(x.address) ? 0 : 1));
    const contract =
        sorted.find((x) => x.chainId === chainId && isValidHoldersContract(x.chainId, x.address)) ??
        sorted.find((x) => isValidHoldersContract(x.chainId, x.address));
    if (contract?.chainId && contract.address) return { chainId: contract.chainId, address: contract.address };
    return null;
}

/**
 * The hide items to submit for a token: one per `platform_info` contract so the
 * token is hidden on every chain it trades on, falling back to the single
 * resolved contract. `coin_id` follows the backend contract (coingecko id, or
 * the address when the token has no id).
 */
export function resolveTokenHideItems(
    token: Pick<CoinGeckoToken, 'id' | 'name' | 'symbol' | 'chainId' | 'address' | 'platform_info'>,
    chainId?: number,
    address?: string,
): HiddenTokenSubmitItem[] {
    const resolvedChainId = chainId ?? token.chainId;
    const resolvedAddress = address ?? token.address;
    const coinId = token.id || resolvedAddress || '';
    if (!coinId) return [];

    const platformItems = (token.platform_info ?? [])
        .filter((x) => x.chain_id && x.token_address)
        .map((x) => ({
            coin_id: coinId,
            chain_id: x.chain_id,
            address: x.token_address,
            name: token.name,
            symbol: token.symbol,
        }));
    if (platformItems.length) return platformItems;

    if (!resolvedChainId || !resolvedAddress) return [];
    return [
        {
            coin_id: coinId,
            chain_id: resolvedChainId,
            address: resolvedAddress,
            name: token.name,
            symbol: token.symbol,
        },
    ];
}

/** Stable key for the client-side hidden-token set. */
export function getHiddenTokenKey(chainId: number, address: string): string {
    const normalizedAddress = isSolanaChain(chainId) ? address : address.toLowerCase();
    return `${normalizeSolChainId(chainId)}:${normalizedAddress}`;
}
