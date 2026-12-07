import { HYPERLIQUID_CHAIN_ID } from '#/constants/hyperliquid.js';
import type { WithdrawSupportedToken, WithdrawSupportedTokenGroup } from '#/providers/types/Firefly.js';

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
export function excludeNonWalletWithdrawTokens(tokens: WithdrawSupportedToken[]) {
    return tokens.filter((token) => Number(token.chain_id) !== HYPERLIQUID_CHAIN_ID);
}
