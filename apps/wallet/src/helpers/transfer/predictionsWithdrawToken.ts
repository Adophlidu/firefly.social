import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';

import type { WithdrawSupportedToken } from '#/providers/types/Firefly.js';

const POLYGON_CHAIN_ID = 137;
/** Native USDC on Polygon: what `/bet/withdraw` withdraws by default. */
const POLYGON_USDC_ADDRESS = '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359';

interface TokenPick {
    address: string;
    chainId: number;
}

function findEntry(whitelist: WithdrawSupportedToken[], { address, chainId }: TokenPick) {
    return whitelist.find((entry) => entry.chain_id === chainId && isSameAddress(entry.token_address, address));
}

/**
 * The token a Predictions withdraw delivers: the first pick that is on the Polymarket withdraw
 * whitelist, else Polygon USDC, else any Polygon entry, else the first entry. The whitelist
 * order is backend config, so the default is matched by address, not by position.
 */
export function resolvePredictionsWithdrawToken(
    whitelist: WithdrawSupportedToken[] | undefined,
    picks: TokenPick[],
): WithdrawSupportedToken | undefined {
    if (!whitelist?.length) return undefined;

    for (const pick of picks) {
        const picked = findEntry(whitelist, pick);
        if (picked) return picked;
    }

    return (
        findEntry(whitelist, { address: POLYGON_USDC_ADDRESS, chainId: POLYGON_CHAIN_ID }) ??
        whitelist.find((entry) => entry.chain_id === POLYGON_CHAIN_ID) ??
        whitelist[0]
    );
}
