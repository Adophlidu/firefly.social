import { SOLANA_BACKEND_CHAIN_ID } from '@dimensiondev/web3/chains/sol';

import { getPolymarketProxyWallet } from '#/batches/getPolymarketProxyWallet.js';
import { getTakeAuthorWallets } from '#/batches/getTakeAuthorWallets.js';
import { getWalletTokenAssets } from '#/batches/getWalletTokenAssets.js';
import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';
import {
    type HyperliquidAssetPosition,
    matchTakePerpsPosition,
    matchTakeTokenHolding,
    resolveHyperliquidDex,
    selectTakePolymarketPositions,
    type TakeBadgeTarget,
    type TakePerpsPosition,
    type TakePolymarketPosition,
    type TakeTokenHolding,
} from '#/helpers/takes/takeBadges.js';
import { getPositionsV3 } from '#/providers/firefly/prediction/getPositionsV3.js';
import { postHyperliquidInfo } from '#/services/postHyperliquidInfo.js';

export type TakeLiveBadgeData =
    | { family: 'polymarket'; positions: TakePolymarketPosition[] }
    | { family: 'perps'; position: TakePerpsPosition }
    | { family: 'token'; holding: TakeTokenHolding };

/** `no-wallet`: the author has no Firefly wallet for this family; `data: null`: it holds nothing. */
export type TakeLiveBadgeResult = { status: 'no-wallet' } | { status: 'loaded'; data: TakeLiveBadgeData | null };

const POSITIONS_LIMIT = 100;

/**
 * The author's wallets and proxy change rarely, so they are cached apart from
 * the positions: every Take of one author, whatever its target, reuses them.
 */
function fetchAuthorWallets(lensAccount: string) {
    return queryClient.fetchQuery({
        queryKey: takeQueryKeys.authorWallets(lensAccount.toLowerCase()),
        queryFn: () => getTakeAuthorWallets(lensAccount),
        staleTime: STALE_TIMES.MINUTE_30,
    });
}

async function fetchPolymarketPositions(evm: string, eventId: string): Promise<TakeLiveBadgeResult> {
    const proxy = await queryClient.fetchQuery({
        queryKey: takeQueryKeys.polymarketProxyWallet(evm),
        queryFn: () => getPolymarketProxyWallet(evm),
        staleTime: STALE_TIMES.MINUTE_30,
    });
    if (!proxy) return { status: 'loaded', data: null };

    const { positions } = await getPositionsV3({
        address: proxy,
        status: 'OPEN',
        limit: POSITIONS_LIMIT,
        eventId,
        sortBy: 'CURRENT_VALUE',
        sortDirection: 'DESC',
        excludeRedeemable: true,
    });
    const selected = selectTakePolymarketPositions(positions, eventId);
    return { status: 'loaded', data: selected.length ? { family: 'polymarket', positions: selected } : null };
}

async function fetchPerpsPosition(evm: string, coin: string): Promise<TakeLiveBadgeResult> {
    const dex = resolveHyperliquidDex(coin);
    // One clearinghouse read per author and dex, shared by every Take on that dex.
    const state = await queryClient.fetchQuery({
        queryKey: takeQueryKeys.hyperliquidClearinghouseState(evm, dex),
        queryFn: () =>
            postHyperliquidInfo<{ assetPositions?: HyperliquidAssetPosition[] }>({
                type: 'clearinghouseState',
                user: evm,
                ...(dex ? { dex } : {}),
            }),
        staleTime: STALE_TIMES.MINUTE_1,
    });
    const position = matchTakePerpsPosition(state.assetPositions ?? [], coin);
    return { status: 'loaded', data: position ? { family: 'perps', position } : null };
}

async function fetchTokenHolding(
    address: string,
    target: Extract<TakeBadgeTarget, { family: 'token' }>,
): Promise<TakeLiveBadgeResult> {
    const assets = await queryClient.fetchQuery({
        queryKey: takeQueryKeys.walletTokenAssets(address, target.chainId),
        queryFn: () => getWalletTokenAssets(address, target.chainId),
        staleTime: STALE_TIMES.MINUTE_1,
    });
    const holding = matchTakeTokenHolding(assets, target, address);
    return { status: 'loaded', data: holding ? { family: 'token', holding } : null };
}

/**
 * What the Take's author holds now in its target (FW-8380), read like the
 * Android app: Lens account → Firefly (Privy) wallet → Polymarket positions,
 * Hyperliquid clearinghouse state or the swap backend's balances. Throws when a
 * lookup fails; the caller treats that like a pending result.
 */
export async function getTakeLiveBadge(lensAccount: string, target: TakeBadgeTarget): Promise<TakeLiveBadgeResult> {
    const wallets = await fetchAuthorWallets(lensAccount);
    switch (target.family) {
        case 'polymarket':
            return wallets?.evm ? fetchPolymarketPositions(wallets.evm, target.eventId) : { status: 'no-wallet' };
        case 'perps':
            return wallets?.evm ? fetchPerpsPosition(wallets.evm, target.coin) : { status: 'no-wallet' };
        case 'token': {
            const address = target.chainId === SOLANA_BACKEND_CHAIN_ID ? wallets?.solana : wallets?.evm;
            return address ? fetchTokenHolding(address, target) : { status: 'no-wallet' };
        }
    }
}
