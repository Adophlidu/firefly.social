import { AsyncStatus } from '@dimensiondev/enums';
import { createPerpsClient, type PerpsClient, resolveCoinStatic } from '@dimensiondev/perps-core';
import { formatPerpsPrice } from '@dimensiondev/perps-core/utils';
import { type PerpsAddress, perpsMarketsQueryOptions } from '@dimensiondev/perps-react';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';

import type { PerpsCloseShare } from '#/components/Perps/perpsOrderShare.js';
import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import { buildTakeComposeProps } from '#/controllers/openTakeCompose.js';
import { isInternalLensHandle } from '#/helpers/isInternalLensHandle.js';
import { ltp1PerpsEntityTag } from '#/helpers/ltp1/producers/perps.js';
import {
    buildPerpsWeeklyRecap,
    PERPS_WEEKLY_RECAP_WINDOW_MS,
    type PerpsRecapFill,
    type PerpsWeeklyRecap,
} from '#/helpers/perps/buildPerpsWeeklyRecap.js';
import { computePerpsCloseRoe, summarizePerpsCloseFills } from '#/helpers/perps/perpsCloseResult.js';
import {
    mapPerpsPositionToCommentPosition,
    pickPerpsPosition,
} from '#/helpers/perps/perpsPositionToCommentPosition.js';
import type { PerpsShareImageParams } from '#/helpers/perpsShareImage.js';
import { queryMyAllConnections } from '#/helpers/queryMyAllConnections.js';
import type { Ltp1PerpsPosition } from '#/helpers/takes/fireflyPosition.js';
import { buildLtp1PerpsTakePayload } from '#/helpers/takes/takePayloads.js';
import { logger } from '#/libs/Logger.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';
import { ensureFireflyLensSessionInStore } from '#/services/ensureFireflyLensSessionInStore.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

/**
 * Data behind the post-trade share prompts. Runs outside any PerpsClientProvider (the prompts live
 * in the app-wide PerpsNotifications), so it keeps one HTTP-only Hyperliquid client of its own;
 * the market list goes through the shared query cache under the same key the perps page uses.
 */

let sharedClient: PerpsClient | null = null;

function getClient() {
    // Only `info` (HTTP) is used, so the lazy WebSocket transport never opens.
    sharedClient ??= createPerpsClient();
    return sharedClient;
}

async function resolvePerpsMarket(coin: string) {
    const markets = await queryClient.fetchQuery({
        ...perpsMarketsQueryOptions(getClient()),
        staleTime: STALE_TIMES.MINUTE_5,
    });
    return resolveCoinStatic(markets, coin);
}

/**
 * Whether the user can publish a Take: the same precondition as `TakeAccountGate`, a Firefly Lens
 * account or the user's own Lens account. The Firefly one is recovered on demand when the store
 * has not loaded it yet (it loads only where a Takes surface mounted).
 */
async function canPublishTake(): Promise<boolean> {
    const lensProfile = useLensProfileStore.getState().currentProfile;
    if (lensProfile && !isInternalLensHandle(lensProfile.handle)) return true;

    const fireflyLens = useFireflyLensProfileStore.getState();
    if (fireflyLens.currentProfile) return true;
    if (fireflyLens.status !== AsyncStatus.Idle) return false;

    const uid = useFireflyProfileStore.getState().currentProfile?.profileId;
    if (!uid) return false;
    await ensureFireflyLensSessionInStore(
        fireflyLens,
        () => useFireflyProfileStore.getState().currentProfile?.profileId === uid,
    );
    return !!useFireflyLensProfileStore.getState().currentProfile;
}

/** The compose payload of a Take on a perps market, as the market's Takes tab builds it. */
function buildPerpsMarketTakeComposeProps({
    coin,
    assetIndex,
    position,
}: {
    coin: string;
    assetIndex: number;
    position?: Ltp1PerpsPosition | null;
}): ComposeModalOpenProps {
    return buildTakeComposeProps({
        ...buildLtp1PerpsTakePayload({ coin, assetIndex, position, entityTag: ltp1PerpsEntityTag(assetIndex) }),
        channel: null,
    });
}

async function fetchTakePosition(user: string, coin: string, dex: string): Promise<Ltp1PerpsPosition | null> {
    const state = await getClient().info.clearinghouseState({ user: user as PerpsAddress, dex });
    const position = pickPerpsPosition(state.assetPositions, coin);
    return position ? mapPerpsPositionToCommentPosition(position) : null;
}

/**
 * Opens the composer for a post about a perps trade: a Take on the market (so the post shows in
 * its Takes tab, with the user's position snapshot when `user` still holds one) when the user can
 * publish one, otherwise the plain composer with the same text and images plus `link`. A Take
 * names its market itself, so it carries no link.
 */
export async function openPerpsTradeCompose({
    coin,
    user,
    text,
    link,
    images,
}: {
    coin: string;
    /** The trader's address: attaches their open position in `coin` to the Take. */
    user?: string;
    text: string;
    /** The market link a plain post ends with. */
    link: string;
    images?: ComposeModalOpenProps['images'];
}) {
    try {
        const [market, canTake] = await Promise.all([resolvePerpsMarket(coin), canPublishTake()]);
        if (market && canTake) {
            const position = user
                ? await fetchTakePosition(user, coin, market.dex).catch((error) => {
                      logger.warn('Failed to read the perps position for the Take.', error);
                      return null;
                  })
                : null;
            openComposeModal({
                ...buildPerpsMarketTakeComposeProps({ coin, assetIndex: market.hlCoinIndex, position }),
                chars: text,
                images,
            });
            return;
        }
    } catch (error) {
        logger.warn('Failed to prepare the perps Take, falling back to a plain post.', error);
    }

    openComposeModal({ type: 'compose', chars: [text, ' \n\n', link], images });
}

export interface PerpsCloseResult {
    /** Raw Hyperliquid market name. */
    coin: string;
    side: 'long' | 'short';
    leverage: number;
    /** Return on equity in percent. */
    roe: number;
    /** Formatted, e.g. `$61,631.0`. */
    entryPrice: string;
    exitPrice: string;
    fullyClosed: boolean;
}

const FILLS_LOOKBACK_MS = 5 * 60 * 1000;
const FILL_RETRY_DELAYS = [0, 1500, 3000];

/**
 * The result of a close: the closing fills of the settled orders (retried briefly, the fills
 * endpoint can lag the order response) plus the leverage the market is set to. Null when the
 * fills never show up or closed nothing.
 */
export async function fetchPerpsCloseResult(
    user: string,
    close: PerpsCloseShare,
    signal?: AbortSignal,
): Promise<PerpsCloseResult | null> {
    const client = getClient();
    const address = user as PerpsAddress;
    const startTime = Date.now() - FILLS_LOOKBACK_MS;

    for (const delay of FILL_RETRY_DELAYS) {
        if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
        if (signal?.aborted) return null;
        const fills = await client.info.userFillsByTime({ user: address, startTime }, signal);
        const summary = summarizePerpsCloseFills(fills, close);
        if (!summary) continue;

        const [assetData, market] = await Promise.all([
            client.info.activeAssetData({ user: address, coin: close.coin }, signal),
            resolvePerpsMarket(close.coin),
        ]);
        const leverage = assetData.leverage.value;
        if (!market || !Number.isFinite(leverage) || leverage < 1) return null;

        const format = (value: string) => `$${formatPerpsPrice(value, market.meta.szDecimals)}`;
        return {
            coin: close.coin,
            side: summary.side,
            leverage,
            roe: computePerpsCloseRoe({ ...summary, leverage }),
            entryPrice: format(summary.entryPrice),
            exitPrice: format(summary.exitPrice),
            fullyClosed: summary.fullyClosed,
        };
    }

    return null;
}

/** Name and avatar for the share card, as the position share button shows them. */
export async function fetchPerpsShareIdentity(user: string): Promise<PerpsShareImageParams['identity']> {
    const connections = await queryClient.fetchQuery(queryMyAllConnections).catch(() => null);
    const account = connections?.fireflyAccount;
    // Stamp avatars are generated placeholders; the card draws the initial instead.
    const avatarUrl = account?.avatar && !account.avatar.includes('stamp.firefly.land') ? account.avatar : undefined;
    return { displayName: account?.displayName || formatAddressEthereum(user, 4), avatarUrl };
}

/** `userFillsByTime` returns at most this many fills per call; a full page means there may be more. */
const FILLS_PAGE_SIZE = 2000;
/** 10k fills in a week is far past any manual trader; the recap stops reading there. */
const MAX_RECAP_FILL_PAGES = 5;

async function fetchRecapFills(user: PerpsAddress, startTime: number, endTime: number, signal?: AbortSignal) {
    const client = getClient();
    const fills = new Map<string, PerpsRecapFill>();
    let from = startTime;
    for (let page = 0; page < MAX_RECAP_FILL_PAGES; page += 1) {
        const batch = await client.info.userFillsByTime(
            { user, startTime: from, endTime, aggregateByTime: true },
            signal,
        );
        // Pages overlap on the boundary millisecond (fills of one order share it): dedupe by trade id.
        for (const fill of batch) fills.set(`${fill.tid}:${fill.oid}:${fill.time}`, fill);

        if (batch.length < FILLS_PAGE_SIZE) break;
        const last = Math.max(...batch.map((fill) => fill.time));
        if (last <= from) break;
        from = last;
    }

    return [...fills.values()];
}

/**
 * The user's perps week: fills of the last 7 days plus the `portfolio` history for the week's
 * return. A failed `portfolio` call only drops the return. Null when no trade closed in the week.
 */
export async function fetchPerpsWeeklyRecap(user: string, signal?: AbortSignal): Promise<PerpsWeeklyRecap | null> {
    const address = user as PerpsAddress;
    const now = Date.now();
    const [fills, portfolio] = await Promise.all([
        fetchRecapFills(address, now - PERPS_WEEKLY_RECAP_WINDOW_MS, now, signal),
        getClient()
            .info.portfolio({ user: address }, signal)
            .catch((error) => {
                logger.warn('Failed to read the perps portfolio for the weekly recap.', error);
                return undefined;
            }),
    ]);
    return buildPerpsWeeklyRecap({ fills, portfolio, now });
}
