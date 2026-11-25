import BetHistoryEmptyIcon from '@dimensiondev/assets/bet-history-empty.svg';
import betImageFallback from '@dimensiondev/assets/bet-image-fallback.svg?url';
import WarnIcon from '@dimensiondev/assets/warn.svg';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { useLongPress } from '@dimensiondev/hooks/useLongPress';
import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { ArrowDownIcon } from '@dimensiondev/icons/ArrowDownIcon';
import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { toPolymarketPositionSortBy } from '@dimensiondev/polymarket/positionsV3';
import type { PolymarketV2PositionSortBy } from '@dimensiondev/types/firefly';
import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { cn } from '@dimensiondev/utils/cn';
import { formatPercentRate } from '@dimensiondev/utils/formatPercentRate';
import { formatPriceToCents } from '@dimensiondev/utils/formatPriceToCents';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { waitForEthereumTransaction } from '@dimensiondev/web3/actions/waitForEthereumTransaction';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { Plural, Trans } from '@lingui/react/macro';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { useMutation, useQueryClient, useSuspenseInfiniteQuery, useSuspenseQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import dayjs from 'dayjs';
import { compact } from 'lodash-es';
import type React from 'react';
import { useMemo, useState } from 'react';
import { type Address, formatUnits, type Hash, parseUnits } from 'viem';
import { polygon } from 'viem/chains';
import { useConfig } from 'wagmi';

import { AutoRedeemDialog } from '#/components/Bet/AutoRedeemDialog.js';
import { BetExploreMarketsButton } from '#/components/Bet/BetExploreMarketsButton.js';
import { PositionShareSheet } from '#/components/Bet/PositionShare.js';
import { PositionShareEntrance } from '#/components/Bet/PositionShareEntrance.js';
import { Button } from '#/components/Button.js';
import {
    DialogOrDrawer,
    DialogOrDrawerClose,
    DialogOrDrawerContent,
    DialogOrDrawerTitle,
    DialogOrDrawerTrigger,
} from '#/components/DialogOrDrawer.js';
import { Image } from '#/components/Image.js';
import { ListInPage } from '#/components/ListInPage.js';
import { UNDERLINE_TAB_ITEM_CLASS_NAME, UNDERLINE_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { formatDate } from '#/helpers/formatDate.js';
import { formatPnlUSD } from '#/helpers/formatPnlUSD.js';
import { useLocale } from '#/helpers/getCookies.js';
import { toPolymarketClaimItem } from '#/helpers/polymarketClaim.js';
import {
    CONFIRMING_POSITION_POLL_INTERVAL_MS,
    getPositionsQueryKeys,
    hasConfirmingPosition,
} from '#/helpers/polymarketPositionsCache.js';
import { getPositionShareImagePayload } from '#/helpers/polymarketShareImage.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { usePolymarketShareIdentity } from '#/hooks/usePolymarketShareIdentity.js';
import { useSignMessageWithPrivy } from '#/hooks/useSignMessageWithPrivy.js';
import {
    mapPolymarketV2ToLegacy,
    type PolymarketActivityItem,
    type PolymarketActivityMarketAction,
    type PolymarketPosition,
    type PolymarketRewardType,
} from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';
import { store } from '#/store/index.js';

const PAGE_SIZE = 20;

export enum HistoryTab {
    ClosedPositions = 'closed-positions',
    TradingActivities = 'trading-activities',
}

type ClosedPositionSortBy = Extract<PolymarketV2PositionSortBy, 'TIMESTAMP' | 'REALIZEDPNL' | 'AVGPRICE' | 'TITLE'>;

const CLOSED_POSITION_SORT_OPTIONS: Array<{ value: ClosedPositionSortBy; label: React.ReactNode }> = [
    { value: 'TIMESTAMP', label: <Trans>Date</Trans> },
    { value: 'REALIZEDPNL', label: <Trans>PnL</Trans> },
    { value: 'AVGPRICE', label: <Trans>Avg Price</Trans> },
    { value: 'TITLE', label: <Trans>Alphabetically</Trans> },
];

export function History({ initialTab }: { initialTab?: 'closed-positions' | 'trading-activities' }) {
    const [tab, setTab] = useState<HistoryTab>(
        initialTab === 'trading-activities' ? HistoryTab.TradingActivities : HistoryTab.ClosedPositions,
    );

    return (
        <div className="w-full">
            <div className="sticky top-11 z-10 mt-2 flex w-full items-center border-b border-ui-v2-border-subtle bg-ui-v2-surface-background px-4">
                <TabBar className="min-w-0 flex-1" value={tab} onValueChange={(value) => setTab(value as HistoryTab)}>
                    <TabBarList className={cn(UNDERLINE_TAB_LIST_CLASS_NAME, 'w-full')}>
                        <TabBarItem value={HistoryTab.ClosedPositions} className={UNDERLINE_TAB_ITEM_CLASS_NAME}>
                            <Trans>Closed Positions</Trans>
                        </TabBarItem>
                        <TabBarItem value={HistoryTab.TradingActivities} className={UNDERLINE_TAB_ITEM_CLASS_NAME}>
                            <Trans>Trading Activities</Trans>
                        </TabBarItem>
                    </TabBarList>
                </TabBar>
            </div>
            {tab === HistoryTab.ClosedPositions ? <ClosedPositionsHistory /> : <TradingActivitiesHistory />}
        </div>
    );
}

function ClosedPositionsHistory() {
    const locale = useLocale();
    const { data: account } = useSuspenseQuery(getPolymarketAccountQueryOptions());
    const [sortBy, setSortBy] = useState<ClosedPositionSortBy>('TIMESTAMP');
    const proxyAddress = account.proxyAddress;
    const proxy = proxyAddress.toLowerCase();
    // Auto-redeem closes resolved markets server-side; the manual close-all entry stays hidden while it is on.
    const autoRedeemEnabled = account.auto_redeem_enabled === true;

    // Keyed on proxy only — changing sortBy won't trigger a re-fetch of these 200 items
    const { data: redeemablePositions = EMPTY_LIST } = useSuspenseQuery({
        queryKey: ['polymarket-history-redeemable', proxy, sortBy],
        async queryFn() {
            const { positions } = await getFireflyEndpoint().getPolymarketPositions(proxyAddress, {
                status: 'REDEEMABLE',
                limit: 200,
                locale,
                sortBy: sortBy === 'TIMESTAMP' ? 'CURRENT_VALUE' : undefined,
            });
            return positions.map((p) => mapPolymarketV2ToLegacy(p, false)).filter((x) => x.shares > 0);
        },
        staleTime: 30_000,
        // Poll until every redemption settles (curPrice snaps to 0/1), then stop.
        refetchInterval: (query) =>
            (query.state.data ?? []).some((position) => position.isConfirming === true)
                ? CONFIRMING_POSITION_POLL_INTERVAL_MS
                : false,
    });

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['polymarket-history-closed-positions', proxy, sortBy],
        initialPageParam: null as string | null,
        async queryFn({ pageParam }) {
            const { positions, nextCursor } = await getFireflyEndpoint().getPolymarketPositions(proxyAddress, {
                status: 'CLOSED',
                cursor: pageParam,
                limit: PAGE_SIZE,
                sortBy: toPolymarketPositionSortBy(sortBy),
                sortDirection: 'DESC',
                locale,
            });
            return {
                data: positions.map((p) => mapPolymarketV2ToLegacy(p, true)).filter((x) => x.shares > 0),
                nextCursor,
            };
        },
        getNextPageParam: (lastPage) => lastPage.nextCursor,
        // Poll until every settlement (realizedPnl) is computed, then stop.
        refetchInterval: (query) =>
            hasConfirmingPosition(query.state.data) ? CONFIRMING_POSITION_POLL_INTERVAL_MS : false,
        select: (data) => data.pages.flatMap((p) => p.data || []),
    });

    // Always sorted client-side: v3 has no AVGPRICE/TITLE sort, and redeemable rows interleave.
    const positions = useMemo(
        () => sortClosedPositions(dedupePositions([...redeemablePositions, ...(queryResult.data || [])]), sortBy),
        [redeemablePositions, queryResult.data, sortBy],
    );
    const closeableLosses = useMemo(
        () =>
            sortClosedPositions(
                // Never close an unfinalized settlement — its PnL/claim amount is unknown.
                positions.filter(
                    (position) =>
                        position.isClaimable && !position.isWin && !position.is_closed && !position.isConfirming,
                ),
                'TIMESTAMP',
            ),
        [positions],
    );

    return (
        <div className="w-full pb-8">
            {positions.length ? (
                <div className="flex items-center justify-between gap-3 px-4 pt-4">
                    {closeableLosses.length && !autoRedeemEnabled ? (
                        <CloseLossesDialog proxyAddress={proxyAddress} positions={closeableLosses} showAutoRedeemEntry>
                            <button
                                type="button"
                                className="flex h-9 items-center gap-1 rounded-full bg-ui-v2-surface-base px-4 text-sm font-medium leading-[18px] text-main"
                                onClick={() =>
                                    captureWalletTelemetryEvent(
                                        WalletTelemetryEventId.BETS_POSITION_CLOSE_OPEN_SUCCESS,
                                        {
                                            proxy_wallet_address: proxyAddress,
                                        },
                                    )
                                }
                            >
                                <ArchiveIcon className="size-3.5" />
                                <Trans>Close all the losses</Trans>
                            </button>
                        </CloseLossesDialog>
                    ) : null}
                    <ClosedPositionSortDialog value={sortBy} onValueChange={setSortBy} />
                </div>
            ) : null}

            <ListInPage<PolymarketPosition>
                queryResult={{ ...queryResult, data: positions }}
                VirtualListProps={{
                    listKey: `polymarket-history-closed-positions:${proxy}:${sortBy}`,
                    computeItemKey: getPositionKey,
                    itemContent: getClosedPositionContent,
                    context: {
                        footerText: <Trans>No more positions</Trans>,
                    },
                }}
                NoResultsFallbackProps={{
                    className: 'px-4',
                    size: 'md',
                    illustration: BetHistoryEmptyIcon,
                    message: <Trans>No positions found</Trans>,
                    action: <BetExploreMarketsButton proxyAddress={proxyAddress} />,
                }}
            />
        </div>
    );
}

function TradingActivitiesHistory() {
    const locale = useLocale();

    const { data: account } = useSuspenseQuery(getPolymarketAccountQueryOptions());
    const proxy = account.proxyAddress.toLowerCase();
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['polymarket-user-activity', proxy],
        initialPageParam: undefined as undefined | string,
        async queryFn({ pageParam }) {
            return getFireflyEndpoint().getPolymarketUserActivity({
                proxyWallet: proxy,
                cursor: pageParam,
                locale,
            });
        },
        getNextPageParam: (lastPage) => {
            return lastPage?.cursor ?? undefined;
        },
        select: (data) => {
            return data.pages.flatMap((page) => page.result || []);
        },
    });

    return (
        <ListInPage<PolymarketActivityItem>
            queryResult={queryResult}
            className="mb-8"
            VirtualListProps={{
                listKey: `polymarket-history`,
                computeItemKey: (index, item) => `${item.transactionHash}-${index}`,
                itemContent: getActivityContent,
                context: {
                    footerText: <Trans>No more history</Trans>,
                },
            }}
            NoResultsFallbackProps={{
                className: 'px-4',
                size: 'md',
                illustration: BetHistoryEmptyIcon,
                message: <Trans>No activities found</Trans>,
                action: <BetExploreMarketsButton proxyAddress={account.proxyAddress} />,
            }}
        />
    );
}

function ClosedPositionSortDialog({
    value,
    onValueChange,
}: {
    value: ClosedPositionSortBy;
    onValueChange: (value: ClosedPositionSortBy) => void;
}) {
    const [open, setOpen] = useState(false);
    const selectedOption = CLOSED_POSITION_SORT_OPTIONS.find((option) => option.value === value);

    return (
        <DialogOrDrawer open={open} onOpenChange={setOpen}>
            <DialogOrDrawerTrigger asChild>
                <button
                    type="button"
                    className="ml-auto flex h-9 items-center gap-1.5 rounded-full bg-ui-v2-surface-base px-3 text-sm leading-[18px] text-main"
                >
                    <span>{selectedOption?.label}</span>
                    <ChevronDownIcon className="size-3.5" />
                </button>
            </DialogOrDrawerTrigger>
            <DialogOrDrawerContent className="w-full rounded-t-[36px] px-4 pb-4 pt-2" bodyClassName="px-4 pb-4 pt-2">
                <VisuallyHidden asChild>
                    <DialogOrDrawerTitle>
                        <Trans>Sort closed positions</Trans>
                    </DialogOrDrawerTitle>
                </VisuallyHidden>
                <div className="mx-auto mb-3 h-1 w-12 rounded-full bg-[#d1d1d1]" />
                <div className="flex flex-col gap-2">
                    {CLOSED_POSITION_SORT_OPTIONS.map((option) => {
                        const active = option.value === value;
                        return (
                            <button
                                key={option.value}
                                type="button"
                                className="flex w-full items-center justify-between gap-2.5 p-2 text-left text-base font-semibold leading-6 text-main"
                                onClick={() => {
                                    onValueChange(option.value);
                                    setOpen(false);
                                }}
                            >
                                <span>{option.label}</span>
                                {active ? (
                                    <CheckCircleIcon variant="filled" color="#16a34a" className="size-6" />
                                ) : null}
                            </button>
                        );
                    })}
                </div>
            </DialogOrDrawerContent>
        </DialogOrDrawer>
    );
}

function getPositionKey(index: number, item: PolymarketPosition) {
    return item.Id || item.tokenId || item.conditionId || String(index);
}

function getClosedPositionContent(index: number, item: PolymarketPosition) {
    return (
        <div key={getPositionKey(index, item)} className="px-4 pt-4">
            <ClosedPositionCard position={item} />
        </div>
    );
}

function ClosedPositionCard({ position }: { position: PolymarketPosition }) {
    const totalBought = position.total_buy || position.shares;
    const totalTrade = BigNumber(position.avg_price).times(totalBought);
    const currentValue = position.current_value;
    const settlementValue =
        typeof currentValue === 'number' && Number.isFinite(currentValue)
            ? BigNumber(currentValue)
            : totalTrade.plus(position.pnl);
    const pnlRate = totalTrade.gt(0)
        ? Math.max(BigNumber(position.pnl).div(totalTrade).toNumber(), -1)
        : position.pnl_rate;
    const isWon = position.pnl > 0;
    const isConfirming = position.isConfirming ?? false;

    const [shareSheetOpen, setShareSheetOpen] = useState(false);
    const shareIdentity = usePolymarketShareIdentity(position.wallet || '');
    const sharePayload = getPositionShareImagePayload({ ...position, is_closed: true }, shareIdentity);
    const longPressHandlers = useLongPress(() => {
        if (sharePayload) setShareSheetOpen(true);
    });

    const navigateToDetail = () => {
        const eventSlug = position.event_slugs?.[0];
        if (!eventSlug) return;
        iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
            path: `/polymarket/event/${encodeURIComponent(eventSlug)}`,
        });
    };

    return (
        <div
            className="group w-full space-y-4 rounded-2xl bg-ui-v2-surface-base p-3"
            {...(sharePayload ? longPressHandlers : null)}
        >
            {sharePayload ? (
                <PositionShareSheet payload={sharePayload} open={shareSheetOpen} onOpenChange={setShareSheetOpen} />
            ) : null}
            <button type="button" className="flex w-full items-center gap-2 text-left" onClick={navigateToDetail}>
                <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-ui-v2-surface-elevated">
                    <Image
                        width={44}
                        height={44}
                        src={position.image}
                        alt={position.title}
                        fallback={betImageFallback}
                        className="size-full object-cover"
                    />
                </div>
                <div className="line-clamp-2 min-w-0 flex-1 text-base font-medium leading-6 text-ui-v2-text-secondary">
                    {position.title || '-'}
                </div>
                {sharePayload ? (
                    <PositionShareEntrance
                        className="opacity-0 group-hover:opacity-100"
                        onClick={() => setShareSheetOpen(true)}
                    />
                ) : null}
            </button>
            <div className="flex items-center justify-between gap-6">
                <div className="flex min-w-0 items-center gap-1">
                    {isConfirming ? (
                        // Gray plain label (no pill/icon) until Won/Lost is known.
                        <span className="text-xs font-medium leading-4 text-ui-v2-text-secondary">
                            <Trans>Confirming...</Trans>
                        </span>
                    ) : (
                        <span
                            className={cn(
                                'flex shrink-0 items-center gap-0.5 rounded-[10px] px-2 py-0.5 text-xs font-medium leading-4',
                                isWon
                                    ? 'bg-ui-v2-text-success/10 text-ui-v2-text-success'
                                    : 'bg-ui-v2-text-danger/10 text-ui-v2-text-danger',
                            )}
                        >
                            {isWon ? (
                                <CheckCircleIcon variant="filled" color="#16a34a" className="size-3.5" />
                            ) : (
                                <CloseCircleIcon variant="filled" color="#e13737" className="size-3.5" />
                            )}
                            <span>{isWon ? <Trans>Won</Trans> : <Trans>Lost</Trans>}</span>
                        </span>
                    )}
                    <span className="truncate text-xs leading-4 text-ui-v2-text-secondary">
                        {position.vote_status || '-'}
                    </span>
                </div>
                <div className="flex shrink-0 flex-col items-end justify-center">
                    <div className="text-base font-semibold leading-6 text-ui-v2-text-secondary">
                        <Trans>{formatTokenItemAmount(totalBought, 2)} shares</Trans>
                    </div>
                    <div className="text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                        <Trans>Avg {formatPriceToCents(position.avg_price, 1)}</Trans>
                    </div>
                </div>
            </div>
            <div className="flex items-center justify-between gap-6">
                {isConfirming ? (
                    // Empty placeholder keeps "Total traded" right-aligned.
                    <div className="flex min-w-0 flex-col" aria-hidden="true" />
                ) : (
                    <div className="flex min-w-0 flex-col">
                        <div
                            className={cn(
                                'truncate text-sm font-semibold leading-5',
                                isWon ? 'text-ui-v2-text-success' : 'text-ui-v2-text-danger',
                            )}
                        >
                            {formatSignedUSD(position.pnl)}({formatSignedPercent(pnlRate)})
                        </div>
                        <div className="truncate text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                            {formatTokenUSD(settlementValue.toString(), { minDisplay: 0.01 })}
                        </div>
                    </div>
                )}
                <div className="flex min-w-0 flex-col items-end">
                    <div className="text-sm font-semibold leading-5 text-ui-v2-text-secondary">
                        {formatTokenUSD(totalTrade.toString())}
                    </div>
                    <div className="text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                        <Trans>Total traded</Trans>
                    </div>
                </div>
            </div>
        </div>
    );
}

function CloseLossesDialog({
    proxyAddress,
    positions,
    showAutoRedeemEntry,
    children,
}: {
    proxyAddress: Address;
    positions: PolymarketPosition[];
    showAutoRedeemEntry?: boolean;
    children: React.ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const [autoRedeemOpen, setAutoRedeemOpen] = useState(false);
    const config = useConfig();
    const queryClient = useQueryClient();
    const signMessage = useSignMessageWithPrivy();
    const proxy = proxyAddress.toLowerCase();
    const claimItems = useMemo(() => compact(positions.map(toPolymarketClaimItem)), [positions]);

    const { mutate, isPending } = useMutation({
        mutationKey: ['polymarket-close-losses', proxy],
        async mutationFn() {
            store.set(showEmbeddedWalletUIAtom, false);
            // Bind the signed message to the specific claim payload so it can't be replayed
            const conditionIds = claimItems
                .map((item) => item.condition_id)
                .sort()
                .join(':');
            const originalMessage = `polymarket claim proceed:${conditionIds}`;
            const signature = await signMessage(originalMessage);
            const data = await getFireflyEndpoint().polymarketBatchClaimV2({
                items: claimItems,
                original_message: originalMessage,
                signature_message: signature,
            });
            await waitForEthereumTransaction(config, polygon.id, data.hash as Hash);
            return data;
        },
        async onSuccess() {
            setOpen(false);
            const positionsQueryKeys = getPositionsQueryKeys(proxyAddress);
            await Promise.all([
                queryClient.refetchQueries({ queryKey: positionsQueryKeys.current, exact: true, type: 'all' }),
                queryClient.refetchQueries({ queryKey: positionsQueryKeys.closed, exact: true, type: 'all' }),
                queryClient.invalidateQueries({ queryKey: ['polymarket-history-redeemable', proxy] }),
                queryClient.invalidateQueries({ queryKey: ['polymarket-history-closed-positions', proxy] }),
                queryClient.invalidateQueries({ queryKey: ['polymarket-claimable-proceeds', proxy] }),
                queryClient.invalidateQueries({ queryKey: ['polymarket-user-activity', proxy] }),
            ]);
            iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
                type: 'position-operation',
                data: { action: 'close-losses', address: proxyAddress },
            });
        },
        onError(error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            enqueueErrorMessage(<Trans>Failed to close losses</Trans>, { description: message });
        },
        onSettled() {
            store.set(showEmbeddedWalletUIAtom, true);
        },
    });

    return (
        <DialogOrDrawer
            open={open}
            onOpenChange={(v) => {
                if (!isPending) setOpen(v);
            }}
        >
            <DialogOrDrawerTrigger asChild>{children}</DialogOrDrawerTrigger>
            <DialogOrDrawerContent className="w-full gap-6 rounded-t-2xl p-6" bodyClassName="gap-6 p-0">
                <div className="flex w-full items-center justify-between gap-4">
                    <DialogOrDrawerTitle className="text-left text-xl font-bold leading-6 text-main">
                        <Trans>Close all the losses</Trans>
                    </DialogOrDrawerTitle>
                    <DialogOrDrawerClose asChild>
                        <button type="button" className="shrink-0 rounded p-1 text-main">
                            <CloseIcon className="size-6" />
                            <span className="sr-only">Close</span>
                        </button>
                    </DialogOrDrawerClose>
                </div>
                <div className="flex min-h-0 flex-col gap-6">
                    <div className="flex flex-col items-center gap-2">
                        <div className="bg-second/60 flex items-center justify-center rounded-full text-primaryBottom">
                            <WarnIcon width={64} height={64} className="text-third" />
                        </div>
                        <div className="text-center text-base font-semibold leading-6 text-main">
                            <Trans>Missed this round</Trans>
                        </div>
                        <div className="text-center text-sm leading-[18px] text-second">
                            <Trans>Better luck on the next prediction.</Trans>
                        </div>
                    </div>

                    {showAutoRedeemEntry ? (
                        <>
                            <button
                                type="button"
                                className="ui-v2 mx-auto flex h-8 shrink-0 items-center rounded-full bg-ui-v2-action-primary/[0.12] px-3 text-small font-medium leading-4 text-ui-v2-action-primary"
                                onClick={() => setAutoRedeemOpen(true)}
                            >
                                <Trans>Enable Auto Redeem</Trans>
                            </button>
                            <AutoRedeemDialog action="enable" open={autoRedeemOpen} onOpenChange={setAutoRedeemOpen} />
                        </>
                    ) : null}

                    <div className="no-scrollbar flex max-h-[280px] min-h-0 w-full flex-col gap-3 overflow-auto px-2">
                        {positions.map((position) => (
                            <div key={getPositionKey(0, position)} className="flex items-center gap-2">
                                <div className="size-10 shrink-0 overflow-hidden rounded-lg bg-lightBg">
                                    <Image
                                        width={40}
                                        height={40}
                                        src={position.image}
                                        alt={position.title}
                                        fallback={betImageFallback}
                                        className="size-full object-cover"
                                    />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="line-clamp-1 text-sm font-semibold leading-5 text-second">
                                        {position.title || '-'}
                                    </div>
                                    <div className="text-base font-bold leading-6 text-main">
                                        <Trans>Lost {formatPnlUSD(getPositionLoss(position))}</Trans>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {claimItems.length < positions.length ? (
                        <div className="text-center text-sm leading-[18px] text-warn">
                            <Trans>
                                {claimItems.length} of {positions.length} positions will be closed
                            </Trans>
                        </div>
                    ) : null}
                    <Button
                        type="button"
                        size="lg"
                        variant="primary"
                        className="h-10 w-full shrink-0 rounded-full font-bold"
                        loading={isPending}
                        disabled={isPending || !claimItems.length}
                        onClick={() => {
                            // Report per market as spec requires
                            for (const position of positions) {
                                captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_POSITION_CLOSE_CLICK, {
                                    proxy_wallet_address: proxyAddress,
                                    event_slug: position.event_slugs?.[0] ?? '',
                                    event_title: position.title ?? '',
                                    market_slug: position.marketSlug ?? '',
                                    market_title: position.title ?? '',
                                    market_outcome: position.resolvedResult ?? '',
                                    amount_usd: String(Math.abs(getPositionLoss(position))),
                                });
                            }

                            mutate();
                        }}
                    >
                        <Trans>Close losses</Trans>
                    </Button>
                </div>
            </DialogOrDrawerContent>
        </DialogOrDrawer>
    );
}

function getActivityContent(index: number, item: PolymarketActivityItem) {
    return <HistoryItem key={`${item.transactionHash}-${index}`} item={item} />;
}

function HistoryItem({ item }: { item: PolymarketActivityItem }) {
    const locale = useLocale();
    const whenRelative = formatDate(dayjs.unix(item.timestamp), 'shortDate', locale);

    const priceCents = useMemo(() => {
        const price = getTradeActivity(item)?.price;
        if (price === undefined) return '-';
        const bn = BigNumber(price);
        if (!bn.isFinite()) return '-';
        return `${removeTrailingZeros(bn.times(100).decimalPlaces(1, BigNumber.ROUND_HALF_UP).toFixed(1))}¢`;
    }, [item]);

    const navigateToDetail = (eventSlug: string) => {
        iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
            path: `/polymarket/event/${encodeURIComponent(eventSlug)}`,
        });
    };

    if (isRewardActivity(item)) {
        const amount = parseUsdcAmount(item.depositWithdraw?.amount);
        return (
            <HistoryCard>
                <div className="flex items-center gap-2">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-ui-v2-surface-elevated">
                        <ArrowDownIcon width={20} height={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold leading-5 text-main">
                            <Trans>Activity Rewards</Trans>
                        </div>
                        <div className="text-xs leading-[14px] text-second">{whenRelative}</div>
                    </div>
                    <div className="shrink-0 text-right text-sm font-semibold leading-5">
                        {amount ? (
                            <span className="text-success">+{formatTokenUSD(amount, { minDisplay: 0.01 })}</span>
                        ) : (
                            <span className="text-second">-</span>
                        )}
                    </div>
                </div>
            </HistoryCard>
        );
    }

    if (item.type === 'deposit' || item.type === 'withdraw') {
        const isIn = item.type === 'deposit';
        const amount = parseUsdcAmount(item.depositWithdraw?.amount);
        return (
            <HistoryCard>
                <div className="flex items-center gap-2">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-ui-v2-surface-elevated">
                        {isIn ? <ArrowDownIcon width={20} height={20} /> : <ArrowUpIcon width={20} height={20} />}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold leading-5 text-main">
                            {isIn ? <Trans>Add Funds</Trans> : <Trans>Withdraw</Trans>}
                        </div>
                        <div className="text-xs leading-[14px] text-second">{whenRelative}</div>
                    </div>
                    <div className="shrink-0 text-right text-sm font-semibold leading-5">
                        {amount ? (
                            <span className={isIn ? 'text-success' : 'text-danger'}>
                                {isIn ? '+' : '-'}
                                {formatTokenUSD(amount, { minDisplay: 0.01 })}
                            </span>
                        ) : (
                            <span className="text-second">-</span>
                        )}
                    </div>
                </div>
            </HistoryCard>
        );
    }

    if (isClaimOrLostActivity(item)) {
        const claim = getClaimActivity(item);
        const trade = claim ?? getTradeActivity(item);
        const isLost =
            item.type === 'lost' ||
            (item.type === 'claim' && claim && !BigNumber(parseUsdcAmount(claim.usdcSize) ?? 0).gt(0));
        if (!trade && !claim) {
            return (
                <HistoryCard>
                    <div className="flex items-center justify-between gap-6">
                        <div
                            className={
                                isLost
                                    ? 'font-bedstead text-sm font-bold leading-5 text-danger'
                                    : 'text-sm font-semibold leading-5 text-main'
                            }
                        >
                            {isLost ? <Trans>Lost</Trans> : <Trans>Claim</Trans>}
                        </div>
                        <div className="text-xs leading-[14px] text-second">{whenRelative}</div>
                    </div>
                </HistoryCard>
            );
        }
        const marketAction = claim ?? trade!;
        const claimedAmount = parseUsdcAmount(marketAction.usdcSize);
        const isClaimed = !isLost && BigNumber(claimedAmount ?? 0).gt(0);
        const handleClick = marketAction.eventSlug ? () => navigateToDetail(marketAction.eventSlug) : undefined;
        return (
            <HistoryCard onClick={handleClick}>
                <MarketHeader image={marketAction.icon} title={marketAction.title} />
                {isClaimed ? (
                    <div className="mt-3 flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-6">
                            <div className="font-bedstead text-sm font-bold leading-5 text-main">
                                <Trans>Claimed</Trans>
                            </div>
                            <div className="text-sm font-semibold leading-5 text-success">
                                +{formatTokenUSD(claimedAmount ?? '0', { minDisplay: 0.01 })}
                            </div>
                        </div>
                        <div className="text-xs leading-[14px] text-second">{whenRelative}</div>
                    </div>
                ) : (
                    <div className="mt-3 flex items-center justify-between gap-6">
                        <div className="font-bedstead text-sm font-bold leading-5 text-danger">
                            <Trans>Lost</Trans>
                        </div>
                        <div className="text-xs leading-[14px] text-second">{whenRelative}</div>
                    </div>
                )}
            </HistoryCard>
        );
    }

    const trade = getTradeActivity(item);
    if (!trade) {
        return (
            <HistoryCard>
                <div className="flex items-center justify-between gap-6">
                    <div className="text-sm font-semibold leading-5 text-main">
                        <Trans>Trade</Trans>
                    </div>
                    <div className="text-xs leading-[14px] text-second">{whenRelative}</div>
                </div>
            </HistoryCard>
        );
    }
    const totalUsd = parseUsdcAmount(trade.usdcSize) ?? '0';
    const shares = (() => {
        const size = parseUsdcAmount(trade.size) ?? '0';
        const n = Number.parseFloat(size);
        if (!Number.isFinite(n)) return { display: '-', count: 0 };
        return { display: formatTokenItemAmount(n, 2), count: n };
    })();
    const handleTradeClick = trade.eventSlug ? () => navigateToDetail(trade.eventSlug) : undefined;
    return (
        <HistoryCard onClick={handleTradeClick}>
            <MarketHeader image={trade.icon} title={trade.title} />
            <div className="mt-3 flex w-full items-start justify-between gap-6">
                <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <div className="font-bedstead text-sm font-bold leading-5">
                        <span>
                            {trade.side === 'buy' ? (
                                <Trans>Buy</Trans>
                            ) : trade.side === 'sell' ? (
                                <Trans>Sell</Trans>
                            ) : null}
                            -
                        </span>
                        {trade.outcome ? (
                            <span className={trade.outcomeIndex === 0 ? 'text-success' : 'text-danger'}>
                                {trade.outcome}
                            </span>
                        ) : (
                            '-'
                        )}
                    </div>
                    <div className="text-xs leading-[14px] text-second">
                        <Plural value={shares.count} one="# share" other="# shares" />
                    </div>
                </div>
                <div className="flex shrink-0 flex-col items-end justify-center">
                    <div className="text-sm font-semibold leading-5 text-main">
                        {formatTokenUSD(totalUsd, { minDisplay: 0.01 })}
                    </div>
                    <div className="text-xs leading-[14px] text-second">
                        <Trans>Total</Trans>
                    </div>
                </div>
            </div>
            <div className="mt-2 flex w-full items-end justify-between gap-6">
                <div className="flex flex-col justify-center">
                    <div className="text-sm font-semibold leading-5 text-main">{priceCents}</div>
                    <div className="text-xs leading-[14px] text-second">
                        <Trans>Price</Trans>
                    </div>
                </div>
                <div className="text-xs leading-[14px] text-second">{whenRelative}</div>
            </div>
        </HistoryCard>
    );
}

type PolymarketRewardActivity = Extract<PolymarketActivityItem, { type: PolymarketRewardType }>;

/** FIFA (`fifa_*_reward`) and CS2 / shared (`polymarket_activity_*_reward`) payout rows. */
function isRewardActivity(item: PolymarketActivityItem): item is PolymarketRewardActivity {
    return item.type.endsWith('_reward');
}

function isClaimOrLostActivity(item: PolymarketActivityItem) {
    return item.type === 'claim' || item.type === 'lost' || (item.type as string) === 'REDEEM';
}

function getClaimActivity(item: PolymarketActivityItem): PolymarketActivityMarketAction | undefined {
    if ('claim' in item && item.claim) return item.claim;
    // V2 API returns trade field for claim records
    const tradeField = (item as Record<string, unknown>).trade;
    if (tradeField && typeof tradeField === 'object' && item.type === 'claim')
        return tradeField as PolymarketActivityMarketAction;
    if ((item.type as string) === 'REDEEM') {
        // Some V2 API responses use uppercase type; try nested `claim` field first
        const nested = (item as Record<string, unknown>).claim;
        if (nested && typeof nested === 'object') return nested as PolymarketActivityMarketAction;
    }
    return undefined;
}

function getTradeActivity(item: PolymarketActivityItem): PolymarketActivityMarketAction | undefined {
    if ('trade' in item && item.trade) return item.trade;
    if ((item.type as string) === 'TRADE') {
        // Some V2 API responses use uppercase type; try nested `trade` field first
        const nested = (item as Record<string, unknown>).trade;
        if (nested && typeof nested === 'object') return nested as PolymarketActivityMarketAction;
    }
    return undefined;
}

function HistoryCard({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
    return (
        <div className="w-full px-4 pt-4">
            {onClick ? (
                <button
                    type="button"
                    className="w-full rounded-2xl bg-ui-v2-surface-base p-3 text-left"
                    onClick={onClick}
                >
                    {children}
                </button>
            ) : (
                <div className="w-full rounded-2xl bg-ui-v2-surface-base p-3">{children}</div>
            )}
        </div>
    );
}

function MarketHeader({ image, title }: { image?: string; title?: string }) {
    return (
        <div className="grid grid-cols-[44px_1fr] gap-2">
            <div className="size-11 overflow-hidden rounded-xl bg-ui-v2-surface-elevated">
                <Image
                    width={44}
                    height={44}
                    src={image}
                    alt={title ?? ''}
                    fallback={betImageFallback}
                    className="size-full object-cover"
                />
            </div>
            <div className="min-w-0">
                <div className="line-clamp-2 text-base font-medium leading-6 text-ui-v2-text-secondary">
                    {title || '-'}
                </div>
            </div>
        </div>
    );
}

function parseUsdcAmount(value?: string) {
    if (!value) return undefined;

    try {
        return formatUnits(/^\d+$/.test(value) ? BigInt(value) : parseUnits(value, 6), 6);
    } catch {
        return undefined;
    }
}

function sortClosedPositions(positions: PolymarketPosition[], sortBy: ClosedPositionSortBy) {
    if (sortBy === 'TIMESTAMP') {
        // Align with iOS: for redeemable positions without closed_time, synthesize a timestamp
        // from endDate (end of that day) so they interleave with closed positions by day.
        const getTimestamp = (p: PolymarketPosition): number => {
            if (p.closed_time) return p.closed_time;
            if (p.endTime) {
                const date = new Date(p.endTime);
                if (!isNaN(date.getTime())) return Math.floor(date.getTime() / 1000);
            }
            if (p.endDate) {
                const date = new Date(p.endDate);
                if (!isNaN(date.getTime())) {
                    date.setHours(23, 59, 59, 0);
                    return Math.floor(date.getTime() / 1000);
                }
            }
            return 0;
        };
        return [...positions].sort((a, b) => getTimestamp(b) - getTimestamp(a));
    }

    return [...positions].sort((a, b) => {
        switch (sortBy) {
            case 'REALIZEDPNL':
                return b.pnl - a.pnl;
            case 'AVGPRICE':
                return b.avg_price - a.avg_price;
            case 'TITLE':
                return a.title > b.title ? -1 : a.title < b.title ? 1 : 0;
            default:
                return 0;
        }
    });
}

function dedupePositions(positions: PolymarketPosition[]) {
    const seen = new Set<string>();
    return positions.filter((position, index) => {
        const key = getPositionKey(index, position);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function formatSignedUSD(value: number) {
    if (value > 0) return `+${formatPnlUSD(value)}`;
    return formatPnlUSD(value);
}

function formatSignedPercent(value: number) {
    const text = formatPercentRate(value);
    if (value > 0 && !text.startsWith('+')) return `+${text}`;
    return text;
}

function getPositionLoss(position: PolymarketPosition) {
    const pnlLoss = Math.abs(Number(position.pnl) || 0);
    if (pnlLoss > 0) return pnlLoss;
    return Math.abs(Number(position.shares) * Number(position.avg_price)) || 0;
}
