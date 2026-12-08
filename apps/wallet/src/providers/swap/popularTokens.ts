import { normalizeSolChainId } from '@dimensiondev/web3/chains/normalizeSolChainId';
import { SOLANA_BACKEND_CHAIN_ID } from '@dimensiondev/web3/chains/sol';
import { ETH_NATIVE_TOKEN_ADDRESS, SOL_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';

import { isSameSwapToken, type SwapTokenIdentity } from '#/helpers/swap/swapPairPolicy.js';
import type { SwapToken } from '#/providers/swap/types.js';

/**
 * Well-known tokens the swap token picker lists above Trendings, in display order.
 *
 * Every address was checked against the Uniswap default token list (EVM) or Jupiter's verified
 * tokens (Solana), and against `/swap/wallet/token/token-detail-batch`, which supplies the logo and
 * price at runtime. A token that endpoint does not return is not rendered, so chains it does not
 * cover (Blast, Linea, Scroll) have no entry here.
 */
const POPULAR_SWAP_TOKENS: Record<number, readonly string[]> = {
    // Ethereum: ETH, USDC, USDT, WBTC, WETH, DAI
    1: [
        ETH_NATIVE_TOKEN_ADDRESS,
        '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
        '0xdAC17F958D2ee523a2206206994597C13D831ec7',
        '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
        '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
        '0x6B175474E89094C44Da98b954EedeAC495271d0F',
    ],
    // BNB Smart Chain: BNB, USDT, USDC, WBNB, ETH, BTCB
    56: [
        ETH_NATIVE_TOKEN_ADDRESS,
        '0x55d398326f99059fF775485246999027B3197955',
        '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d',
        '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
        '0x2170Ed0880ac9A755fd29B2688956BD959F933F8',
        '0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c',
    ],
    // Polygon: POL, USDC, USDT, WETH, WBTC, USDC.e
    137: [
        ETH_NATIVE_TOKEN_ADDRESS,
        '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
        '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
        '0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619',
        '0x1BFD67037B42Cf73acF2047067bd4F2C47D9BfD6',
        '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
    ],
    // Optimism: ETH, USDC, USDT, OP, WETH, WBTC
    10: [
        ETH_NATIVE_TOKEN_ADDRESS,
        '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85',
        '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58',
        '0x4200000000000000000000000000000000000042',
        '0x4200000000000000000000000000000000000006',
        '0x68f180fcCe6836688e9084f035309E29Bf0A2095',
    ],
    // Base: ETH, USDC, USDT, cbBTC, WETH
    8453: [
        ETH_NATIVE_TOKEN_ADDRESS,
        '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
        '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2',
        '0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf',
        '0x4200000000000000000000000000000000000006',
    ],
    // Arbitrum: ETH, USDC, USDT, ARB, WETH, WBTC
    42161: [
        ETH_NATIVE_TOKEN_ADDRESS,
        '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
        '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
        '0x912CE59144191C1204E64559FE8253a0e49E6548',
        '0x82aF49447D8a07e3bd95BD0d56f35241523fBab1',
        '0x2f2a2543B76A4166549F7aaB2e75Bef0aefC5B0f',
    ],
    // Avalanche: AVAX, USDC, USDT, WAVAX
    43114: [
        ETH_NATIVE_TOKEN_ADDRESS,
        '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
        '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7',
        '0xB31f66AA3C1e785363F0875A1B74E27b85FD66c7',
    ],
    // Robinhood: ETH, USDG
    4663: [ETH_NATIVE_TOKEN_ADDRESS, '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168'],
    // Solana: SOL, USDC, USDT, JUP, JitoSOL, WIF
    [SOLANA_BACKEND_CHAIN_ID]: [
        SOL_NATIVE_TOKEN_ADDRESS,
        'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
        'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
        'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
        'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    ],
};

// How many tokens of each chain the "All" filter shows: the native coin and the main stablecoins
// of the largest chains, so the section stays short enough to keep Trendings in reach.
const ALL_NETWORKS_TOKEN_COUNTS: ReadonlyArray<readonly [chainId: number, count: number]> = [
    [1, 4],
    [SOLANA_BACKEND_CHAIN_ID, 2],
    [56, 2],
];

/** The popular tokens of one chain, or the cross-chain selection when no chain is selected. */
export function getPopularSwapTokenRefs(chainId: number | null | undefined): SwapTokenIdentity[] {
    if (!chainId) {
        return ALL_NETWORKS_TOKEN_COUNTS.flatMap(([id, count]) =>
            POPULAR_SWAP_TOKENS[id].slice(0, count).map((address) => ({ chainId: id, address })),
        );
    }

    const normalizedChainId = normalizeSolChainId(chainId);
    return (POPULAR_SWAP_TOKENS[normalizedChainId] ?? []).map((address) => ({ chainId: normalizedChainId, address }));
}

/**
 * Quick-pick sections of the Transfer picker (the "U" and "Native" lists):
 * the USD stablecoins transfers usually move, and each chain's native coin.
 * Addresses mirror POPULAR_SWAP_TOKENS entries (same verified sources).
 */
const TRANSFER_U_SWAP_TOKENS: Record<number, readonly string[]> = {
    // Ethereum: USDC, USDT
    1: ['0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', '0xdAC17F958D2ee523a2206206994597C13D831ec7'],
    // BNB Smart Chain: USDT, USDC
    56: ['0x55d398326f99059fF775485246999027B3197955', '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d'],
    // Polygon: USDC, USDT
    137: ['0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', '0xc2132D05D31c914a87C6611C10748AEb04B58e8F'],
    // Optimism: USDC, USDT
    10: ['0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85', '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58'],
    // Base: USDC, USDT
    8453: ['0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2'],
    // Arbitrum: USDC, USDT
    42161: ['0xaf88d065e77c8cC2239327C5EDb3A432268e5831', '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9'],
    // Avalanche: USDC, USDT
    43114: ['0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E', '0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7'],
    // Robinhood: USDG
    4663: ['0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168'],
    // Solana: USDC, USDT
    [SOLANA_BACKEND_CHAIN_ID]: [
        'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    ],
};

/** The native coin of every chain TRANSFER_U_SWAP_TOKENS covers. */
const TRANSFER_NATIVE_SWAP_TOKENS: Record<number, readonly string[]> = Object.fromEntries(
    Object.keys(TRANSFER_U_SWAP_TOKENS).map((chainId) => [
        Number(chainId),
        [Number(chainId) === SOLANA_BACKEND_CHAIN_ID ? SOL_NATIVE_TOKEN_ADDRESS : ETH_NATIVE_TOKEN_ADDRESS],
    ]),
);

// How many U tokens of each chain the "All" filter shows.
const TRANSFER_U_ALL_NETWORKS_COUNTS: ReadonlyArray<readonly [chainId: number, count: number]> = [
    [1, 2],
    [SOLANA_BACKEND_CHAIN_ID, 2],
    [56, 2],
];

// The native coins the "All" filter shows.
const TRANSFER_NATIVE_ALL_NETWORKS_COUNTS: ReadonlyArray<readonly [chainId: number, count: number]> = [
    [1, 1],
    [SOLANA_BACKEND_CHAIN_ID, 1],
];

export type TransferQuickPickKind = 'u' | 'native';

/** The quick-pick tokens of one kind and chain, or the cross-chain selection when no chain is selected. */
export function getTransferQuickPickTokenRefs(
    kind: TransferQuickPickKind,
    chainId: number | null | undefined,
): SwapTokenIdentity[] {
    const lists =
        kind === 'u'
            ? { perChain: TRANSFER_U_SWAP_TOKENS, allNetworks: TRANSFER_U_ALL_NETWORKS_COUNTS }
            : { perChain: TRANSFER_NATIVE_SWAP_TOKENS, allNetworks: TRANSFER_NATIVE_ALL_NETWORKS_COUNTS };
    if (!chainId) {
        return lists.allNetworks.flatMap(([id, count]) =>
            lists.perChain[id].slice(0, count).map((address) => ({ chainId: id, address })),
        );
    }

    const normalizedChainId = normalizeSolChainId(chainId);
    return (lists.perChain[normalizedChainId] ?? []).map((address) => ({ chainId: normalizedChainId, address }));
}

/** Keeps the curated order and drops every token the detail endpoint did not return. */
export function pickPopularSwapTokens(refs: readonly SwapTokenIdentity[], tokens: readonly SwapToken[]): SwapToken[] {
    return refs.flatMap((ref) => {
        const token = tokens.find((candidate) => !candidate.isStockToken && isSameSwapToken(candidate, ref));
        return token ? [token] : [];
    });
}
