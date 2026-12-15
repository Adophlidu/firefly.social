import { BigNumber } from 'bignumber.js';

import { HYPERLIQUID_CHAIN_ID } from '#/constants/hyperliquid.js';
import type { WithdrawSupportedToken, WithdrawSupportedTokenGroup } from '#/providers/types/Firefly.js';

export interface NormalizedWithdrawTokenGroup {
    key: string;
    tokenSymbol: string;
    tokenName: string;
    tokenIcon: string;
    networks: WithdrawSupportedToken[];
}

/** One row per chain token, keeping the backend's asset order (USDC, USDT, ...). */
export function flattenWithdrawTokenGroups(groups: WithdrawSupportedTokenGroup[]): WithdrawSupportedToken[] {
    return groups.flatMap((group) =>
        group.networks.map((network) => ({
            ...network,
            token_name: group.token_name,
            token_icon: network.token_icon || group.token_icon,
        })),
    );
}

/**
 * Drops the withdraw targets the token pickers cannot hold. The backend lists Hypercore Perps USDC
 * (chain 1337, a 32-hex Relay currency id) for direct Predictions -> Perps transfers; it is not a
 * wallet token, so selecting it in a withdraw, Send or swap picker would break.
 */
export function excludeNonWalletWithdrawTokens<T extends { chain_id: number }>(tokens: T[]): T[] {
    return tokens.filter((token) => Number(token.chain_id) !== HYPERLIQUID_CHAIN_ID);
}

/**
 * Keeps the backend's withdraw token groups and order for the mobile-aligned withdraw picker,
 * dropping non-wallet chains (Hypercore), deduplicating per-chain entries within a group, and
 * emitting a unique key even when separate single-chain groups share the same `group_key`.
 */
export function normalizeWithdrawTokenGroups(groups: WithdrawSupportedTokenGroup[]): NormalizedWithdrawTokenGroup[] {
    const normalized: NormalizedWithdrawTokenGroup[] = [];

    for (const group of groups) {
        const seenChains = new Set<number>();
        const networks: WithdrawSupportedToken[] = [];
        for (const network of excludeNonWalletWithdrawTokens(group.networks)) {
            const chainId = Number(network.chain_id);
            if (seenChains.has(chainId)) continue;
            seenChains.add(chainId);
            networks.push({
                ...network,
                chain_id: chainId,
                token_name: group.token_name,
                token_icon: network.token_icon || group.token_icon,
            });
        }

        if (networks.length === 0) continue;

        const firstNetwork = networks[0];
        const tokenSymbol = group.token_symbol || firstNetwork.token_symbol;
        normalized.push({
            key: `${group.group_key ?? tokenSymbol}:${firstNetwork.chain_id}:${firstNetwork.token_address.toLowerCase()}`,
            tokenSymbol,
            tokenName: group.token_name,
            tokenIcon: group.token_icon || firstNetwork.token_icon,
            networks,
        });
    }

    return normalized;
}

/** Filters grouped withdraw tokens locally by token name, symbol, or network contract address. */
export function filterWithdrawTokenGroups(
    groups: readonly NormalizedWithdrawTokenGroup[],
    keyword: string,
): NormalizedWithdrawTokenGroup[] {
    const query = keyword.trim().toLowerCase();
    if (!query) return [...groups];

    return groups.filter(
        (group) =>
            group.tokenName.toLowerCase().includes(query) ||
            group.tokenSymbol.toLowerCase().includes(query) ||
            group.networks.some(
                (network) =>
                    network.token_symbol.toLowerCase().includes(query) ||
                    network.token_address.toLowerCase().includes(query),
            ),
    );
}

/** Formats a positive `min_checkout_usd` without trailing zero noise (e.g. `$3`, `$10`, `$2.5`). */
export function formatMinCheckoutUsd(minCheckoutUsd: number): string | null {
    const amount = new BigNumber(minCheckoutUsd);
    if (!amount.isFinite() || amount.lte(0)) return null;
    return `$${amount.toFixed()}`;
}
