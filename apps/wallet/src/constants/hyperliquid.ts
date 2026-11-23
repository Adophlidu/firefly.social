import { NetworkType } from '@dimensiondev/enums';
import type { Address } from 'viem';
import { arbitrum } from 'viem/chains';

import type { SwapToken } from '#/providers/swap/types.js';

// -----------------------------------------------------------------------------
// L1 Info API (no SDK)
// @see https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint
// -----------------------------------------------------------------------------

export const HYPERLIQUID_QUERY_KEY_ROOT = 'hyperliquid' as const;

// -----------------------------------------------------------------------------
// Arbitrum One — native USDC used for Hyperliquid deposits
// -----------------------------------------------------------------------------

export const ARBITRUM_CHAIN_ID = arbitrum.id;

export const ARBITRUM_USDC_ADDRESS = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831' as Address;

export const ARBITRUM_USDC_DECIMALS = 6;

// -----------------------------------------------------------------------------
// Hyperliquid (HyperCore) — Relay deposit destination
// @see https://docs.relay.link/references/api/api_guides/hyperliquid-support
// -----------------------------------------------------------------------------

export const HYPERLIQUID_CHAIN_ID = 1337;

/** Relay's special currency identifier for Hyperliquid perps USDC. */
const HYPERLIQUID_USDC_ADDRESS = '0x00000000000000000000000000000000';

/** Hyperliquid books USDC with 8 decimals (not EVM-USDC's 6) — the Relay withdraw API expects raw units of this. */
export const PERPS_USDC_DECIMALS = 8;

// -----------------------------------------------------------------------------
// Bridge / deposit (same addresses as OneKey `packages/shared/types/hyperliquid/perp.constants.ts`)
// -----------------------------------------------------------------------------

/** Official Hyperliquid deposit (bridge) contract on Arbitrum One. */
export const HYPERLIQUID_DEPOSIT_ADDRESS = '0x2df1c51e09aecf9cacb7bc98cb1742757f163df7' as Address;

/** Minimum deposit in USDC (UI convention aligned with OneKey). */
export const MIN_HYPERLIQUID_DEPOSIT_USDC = 5;

/**
 * Hyperliquid rejects an order worth less than this. Used for a hint while typing only: the
 * exchange stays the authority and its rejection is still handled.
 */
export const MIN_HYPERLIQUID_ORDER_VALUE_USDC = 10;

export const arbUsdcTokenFallback: SwapToken = {
    address: ARBITRUM_USDC_ADDRESS,
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: ARBITRUM_USDC_DECIMALS,
    chainId: ARBITRUM_CHAIN_ID,
    logoURI: 'https://sdk-cdn.fun.xyz/images/usdc.svg',
    price: 1,
    networkType: NetworkType.Ethereum,
};

export const hyperliquidUsdcTokenFallback: SwapToken = {
    ...arbUsdcTokenFallback,
    address: HYPERLIQUID_USDC_ADDRESS,
    chainId: HYPERLIQUID_CHAIN_ID,
};

export function isArbitrumUsdcToken(chainId: number, address: string | undefined): boolean {
    return chainId === ARBITRUM_CHAIN_ID && address?.toLowerCase() === ARBITRUM_USDC_ADDRESS.toLowerCase();
}
