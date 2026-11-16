import { HYPERLIQUID_CHAIN_ID } from '#/constants/hyperliquid.js';
import type { WithdrawSupportedToken } from '#/providers/types/Firefly.js';

/**
 * Drops the withdraw targets the token pickers cannot hold. The backend lists Hypercore Perps USDC
 * (chain 1337, a 32-hex Relay currency id) for direct Predictions -> Perps transfers; it is not a
 * wallet token, so selecting it in a withdraw, Send or swap picker would break.
 */
export function excludeNonWalletWithdrawTokens(tokens: WithdrawSupportedToken[]) {
    return tokens.filter((token) => Number(token.chain_id) !== HYPERLIQUID_CHAIN_ID);
}
