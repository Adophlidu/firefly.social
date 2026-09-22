import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { normalizeSolChainId } from '@dimensiondev/web3/chains/normalizeSolChainId';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
    createSwapTokenIdentityKey,
    isSameSwapToken,
    normalizeSwapTokenAddress,
} from '#/helpers/swap/swapPairPolicy.js';
import type { FireflyEndpoint } from '#/providers/firefly/endpoint.js';
import type { SwapEndpoint } from '#/providers/swap/swapEndpoint.js';
import type { SwapToken } from '#/providers/swap/types.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';
import { getSwapEndpoint } from '#/store/swapEndpoint.js';

const EMPTY_TOKENS: SwapToken[] = [];
const LEADING_CASH_TAG_PATTERN = /^\$+\s*/;
const MAX_STOCK_SEARCH_CANDIDATES = 4;

export interface UseRwaTokensOptions {
    enabled?: boolean;
    chainId?: number;
    search?: string;
    selectedToken?: SwapToken | null;
    walletAddress?: string | null;
    balanceChainIds?: number[];
}

export interface UseRwaTokenByIdentityOptions {
    chainId?: number;
    address?: string;
    enabled?: boolean;
}

export function normalizeRwaSearchKeyword(keyword: string): string {
    return keyword.trim().replace(LEADING_CASH_TAG_PATTERN, '').trim();
}

interface RwaSearchDependencies {
    swapEndpoint: Pick<SwapEndpoint, 'getSameStockTokens' | 'searchRwaTokens'>;
    fireflyEndpoint: Pick<FireflyEndpoint, 'searchTokenInfos'>;
}

function dedupeRwaTokens(tokens: readonly SwapToken[]): SwapToken[] {
    const seen = new Set<string>();
    return tokens.filter((token) => {
        const identity = createSwapTokenIdentityKey(token);
        if (seen.has(identity)) return false;
        seen.add(identity);
        return true;
    });
}

export async function searchRwaTokensWithStockCandidates(
    query: string,
    chainId: number | undefined,
    dependencies: RwaSearchDependencies,
): Promise<SwapToken[]> {
    const directResults = await dependencies.swapEndpoint.searchRwaTokens({ query, chainId }, { throwOnError: true });
    if (directResults.length > 0) return dedupeRwaTokens(directResults);

    const tokenInfos = await dependencies.fireflyEndpoint.searchTokenInfos(query, true);
    const selectedCanonicalChainId = chainId === undefined ? undefined : normalizeSolChainId(chainId);
    const seenCandidates = new Set<string>();
    const candidates: Array<{ chainId: number; address: string }> = [];

    for (const token of tokenInfos) {
        if (!token.is_stock || !token.contract_address || !Number.isFinite(token.chain_id)) continue;
        const candidateChainId = normalizeSolChainId(token.chain_id);
        if (selectedCanonicalChainId !== undefined && candidateChainId !== selectedCanonicalChainId) continue;

        const identity = createSwapTokenIdentityKey({ chainId: candidateChainId, address: token.contract_address });
        if (seenCandidates.has(identity)) continue;
        seenCandidates.add(identity);
        candidates.push({ chainId: candidateChainId, address: token.contract_address });
        if (candidates.length === MAX_STOCK_SEARCH_CANDIDATES) break;
    }

    let candidateError: unknown;
    for (const candidate of candidates) {
        try {
            const exactResults = await dependencies.swapEndpoint.getSameStockTokens(candidate, { throwOnError: true });
            if (exactResults.length > 0) return dedupeRwaTokens(exactResults);
        } catch (error) {
            candidateError = error;
        }
    }

    if (candidateError) throw candidateError;
    return [];
}

function mergeRwaTokenBalance(token: SwapToken, balance: SwapToken | undefined): SwapToken {
    if (!balance) return token;
    const price = token.price ?? balance.price;
    const usdValue =
        balance.usdValue ??
        (balance.balance && price !== undefined ? Number.parseFloat(balance.balance) * price : undefined);
    return {
        ...token,
        balance: balance.balance,
        usdValue,
        price,
        isStockToken: true,
    };
}

export function mergeRwaTokenBalances(tokens: SwapToken[], balances: SwapToken[]): SwapToken[] {
    const balancesByToken = new Map(balances.map((token) => [createSwapTokenIdentityKey(token), token]));
    return tokens.map((token) => mergeRwaTokenBalance(token, balancesByToken.get(createSwapTokenIdentityKey(token))));
}

export function getOwnedRwaTokens(metadataTokens: SwapToken[], balances: SwapToken[]): SwapToken[] {
    const metadataByToken = new Map(metadataTokens.map((token) => [createSwapTokenIdentityKey(token), token]));
    return balances
        .filter((token) => token.isStockToken && Number.parseFloat(token.balance ?? '0') > 0)
        .map((balance) => {
            const metadata = metadataByToken.get(createSwapTokenIdentityKey(balance));
            if (!metadata) {
                return {
                    ...balance,
                    chainId: normalizeSolChainId(balance.chainId),
                };
            }
            return mergeRwaTokenBalance(metadata, balance);
        });
}

interface RwaIdentityDependencies {
    swapEndpoint: Pick<SwapEndpoint, 'searchRwaTokens'>;
}

export async function fetchRwaTokenByIdentity(
    chainId: number,
    address: string,
    dependencies: RwaIdentityDependencies,
): Promise<SwapToken | null> {
    const canonicalChainId = normalizeSolChainId(chainId);
    const normalizedAddress = normalizeSwapTokenAddress(chainId, address);
    if (!normalizedAddress) return null;

    const tokens = await dependencies.swapEndpoint.searchRwaTokens(
        {
            query: normalizedAddress,
            chainId: canonicalChainId,
        },
        { throwOnError: true },
    );
    return tokens.find((token) => isSameSwapToken(token, { chainId, address: normalizedAddress })) ?? null;
}

export function useRwaTokenByIdentity({ chainId, address, enabled = true }: UseRwaTokenByIdentityOptions) {
    const canonicalChainId = chainId === undefined ? undefined : normalizeSolChainId(chainId);
    const normalizedAddress =
        chainId === undefined || address === undefined ? undefined : normalizeSwapTokenAddress(chainId, address);

    return useQuery({
        queryKey: ['swap-rwa-token-identity', canonicalChainId, normalizedAddress],
        queryFn: async () => {
            if (!normalizedAddress || canonicalChainId === undefined) return null;
            return fetchRwaTokenByIdentity(canonicalChainId, normalizedAddress, {
                swapEndpoint: getSwapEndpoint(),
            });
        },
        enabled: enabled && !!normalizedAddress && canonicalChainId !== undefined,
        staleTime: 30 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        retry: 2,
    });
}

export function useRwaTokens({
    enabled = true,
    chainId,
    search = '',
    selectedToken,
    walletAddress,
    balanceChainIds,
}: UseRwaTokensOptions = {}) {
    const normalizedSearch = normalizeRwaSearchKeyword(search);
    const requestedBalanceChainIds = balanceChainIds ?? (chainId === undefined ? undefined : [chainId]);
    const balanceApiChainIds = requestedBalanceChainIds
        ? [...new Set(requestedBalanceChainIds.map((id) => (isSolanaChain(id) ? 101 : id)))].sort((a, b) => a - b)
        : undefined;
    const balanceChainKey = balanceApiChainIds?.join(',') ?? 'all';
    const sameStockChainId = selectedToken?.rwaChainId ?? selectedToken?.chainId;
    const sameStockIdentity =
        selectedToken && sameStockChainId !== undefined
            ? createSwapTokenIdentityKey({ chainId: sameStockChainId, address: selectedToken.address })
            : undefined;
    const balanceWalletKey =
        walletAddress && balanceApiChainIds?.length === 1
            ? normalizeSwapTokenAddress(balanceApiChainIds[0], walletAddress)
            : walletAddress?.trim();

    const listQuery = useQuery({
        queryKey: ['swap-rwa-tokens', chainId ?? 'all'],
        queryFn: () => getSwapEndpoint().getRwaTokens({ chainId }, { throwOnError: true }),
        enabled,
        staleTime: 5 * 60 * 1000,
        retry: 2,
    });
    const searchQuery = useQuery({
        queryKey: ['swap-rwa-token-search', normalizedSearch, chainId ?? 'all'],
        queryFn: () =>
            searchRwaTokensWithStockCandidates(normalizedSearch, chainId, {
                swapEndpoint: getSwapEndpoint(),
                fireflyEndpoint: getFireflyEndpoint(),
            }),
        enabled: enabled && normalizedSearch.length > 0,
        staleTime: 60 * 1000,
        retry: 2,
    });
    const sameStockQuery = useQuery({
        queryKey: ['swap-rwa-same-stock', sameStockIdentity],
        queryFn: () =>
            getSwapEndpoint().getSameStockTokens(
                {
                    chainId: sameStockChainId!,
                    address: selectedToken!.address,
                },
                { throwOnError: true },
            ),
        enabled: enabled && selectedToken?.isStockToken === true && sameStockChainId !== undefined,
        staleTime: 5 * 60 * 1000,
        retry: 2,
    });
    const balancesQuery = useQuery({
        queryKey: ['swap-rwa-token-balances', balanceWalletKey, balanceChainKey],
        queryFn: () =>
            getSwapEndpoint().getUserTokenBalances(walletAddress!, balanceApiChainIds, { throwOnError: true }),
        enabled: enabled && !!walletAddress,
        staleTime: 30 * 1000,
    });

    const balances = balancesQuery.data ?? EMPTY_TOKENS;
    const rawTokens = listQuery.data ?? EMPTY_TOKENS;
    const rawSearchResults = normalizedSearch ? (searchQuery.data ?? EMPTY_TOKENS) : EMPTY_TOKENS;
    const rawSameStockTokens = sameStockQuery.data ?? EMPTY_TOKENS;
    const metadataTokens = useMemo(
        () => [...rawTokens, ...rawSearchResults, ...rawSameStockTokens],
        [rawTokens, rawSearchResults, rawSameStockTokens],
    );
    const tokens = useMemo(() => mergeRwaTokenBalances(rawTokens, balances), [rawTokens, balances]);
    const searchResults = useMemo(
        () => mergeRwaTokenBalances(rawSearchResults, balances),
        [rawSearchResults, balances],
    );
    const sameStockTokens = useMemo(
        () => mergeRwaTokenBalances(rawSameStockTokens, balances),
        [rawSameStockTokens, balances],
    );
    const ownedTokens = useMemo(() => getOwnedRwaTokens(metadataTokens, balances), [metadataTokens, balances]);

    return {
        tokens,
        searchResults,
        sameStockTokens,
        ownedTokens,
        isLoading: listQuery.isLoading || balancesQuery.isLoading,
        isSearching: searchQuery.isFetching,
        isLoadingSameStock: sameStockQuery.isLoading,
        listError: listQuery.error,
        searchError: searchQuery.error,
        sameStockError: sameStockQuery.error,
        balancesError: balancesQuery.error,
        error: listQuery.error ?? searchQuery.error ?? sameStockQuery.error ?? balancesQuery.error,
        refetch: () =>
            Promise.all([
                listQuery.refetch(),
                normalizedSearch ? searchQuery.refetch() : Promise.resolve(),
                selectedToken?.isStockToken ? sameStockQuery.refetch() : Promise.resolve(),
                walletAddress ? balancesQuery.refetch() : Promise.resolve(),
            ]),
    };
}
