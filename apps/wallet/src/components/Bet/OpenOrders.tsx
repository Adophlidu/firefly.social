import BetHistoryEmptyIcon from '@dimensiondev/assets/bet-history-empty.svg';
import betImageFallback from '@dimensiondev/assets/bet-image-fallback.svg?url';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatExpirationEtDate, resolveOpenOrderExpiresAt } from '@dimensiondev/utils/formatExpirationEt';
import { formatPriceToCents } from '@dimensiondev/utils/formatPriceToCents';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { multipliedBy, safe } from '@dimensiondev/web3/numbers';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { Trans } from '@lingui/react/macro';
import {
    type InfiniteData,
    useMutation,
    useQueryClient,
    useSuspenseInfiniteQuery,
    useSuspenseQuery,
} from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { BigNumber } from 'bignumber.js';
import { type ReactNode, useCallback, useEffect, useState } from 'react';

import { BetEmptyState } from '#/components/Bet/BetEmptyState.js';
import { OpenOrdersSkeleton } from '#/components/Bet/OpenOrdersSkeleton.js';
import { Button } from '#/components/Button.js';
import {
    DialogOrDrawer,
    DialogOrDrawerClose,
    DialogOrDrawerContent,
    DialogOrDrawerFooter,
    DialogOrDrawerTitle,
    DialogOrDrawerTrigger,
} from '#/components/DialogOrDrawer.js';
import { Image } from '#/components/Image.js';
import { ListInPage } from '#/components/ListInPage.js';
import { closeFireflyWallet } from '#/helpers/closeFireflyWallet.js';
import {
    closeAllSnackbars,
    closeSnackbar,
    enqueueErrorMessage,
    enqueueLoadingMessage,
    enqueueSuccessMessage,
} from '#/helpers/enqueueMessage.js';
import { useLocale } from '#/helpers/getCookies.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { polymarketGammaEndpoint } from '#/providers/polymarket/gamma.js';
import type { PolymarketOpenOrderDetail } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

export function OpenOrders() {
    const locale = useLocale();
    const navigate = useNavigate();
    const { orderId } = useSearch({ from: '/bet/_home/order/open' });
    const { data: account } = useSuspenseQuery(getPolymarketAccountQueryOptions());
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['polymarket-open-orders', account.proxyAddress.toLowerCase()],
        initialPageParam: '',
        async queryFn({ pageParam }) {
            return getFireflyEndpoint().getPolymarketOpenOrdersList({ cursor: pageParam, locale });
        },
        getNextPageParam: (lastPage) => {
            const list = lastPage?.list ?? EMPTY_LIST;
            if (!list.length) return undefined;
            return lastPage.cursor ?? undefined;
        },
        select: (data) => {
            return data.pages.flatMap((p) => p.list ?? EMPTY_LIST);
        },
    });
    const orders = queryResult.data;
    const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = queryResult;

    // Deep link from the web event page (?orderId=...): the target order is snapshotted into
    // state (NOT derived from the query) because the cancel mutation's optimistic removal
    // would otherwise unmount the confirmation while it is open.
    const [deeplinkedOrder, setDeeplinkedOrder] = useState<PolymarketOpenOrderDetail | null>(null);

    useEffect(() => {
        if (!orderId) return;
        // A second deep link for a different order replaces the open confirmation;
        // clearing the snapshot lets the effect re-run for the new id.
        if (deeplinkedOrder) {
            if (orderId !== deeplinkedOrder.id) setDeeplinkedOrder(null);
            return;
        }
        const target = orders.find((item) => item.id === orderId);
        const clearOrderIdParam = () => navigate({ to: '/bet/order/open', search: {}, replace: true });
        if (target) {
            setDeeplinkedOrder(target);
            // Strip the param so back/forward or a re-render doesn't re-trigger; a fresh
            // NAVIGATE carrying the param again still re-opens the confirmation.
            clearOrderIdParam();
        } else if (hasNextPage) {
            // The order may live on a later page; walk pages until found or exhausted
            // (getNextPageParam returns undefined on an empty page, bounding the walk).
            if (!isFetchingNextPage && !isFetchNextPageError) void fetchNextPage().catch(() => undefined);
        } else {
            // No longer open (filled or already cancelled): silently show the list.
            clearOrderIdParam();
        }
    }, [
        orderId,
        deeplinkedOrder,
        orders,
        hasNextPage,
        isFetchingNextPage,
        isFetchNextPageError,
        fetchNextPage,
        navigate,
    ]);

    // Keep the auto-opened confirmation mounted across a concurrent refetch that
    // temporarily empties the list (e.g. after the optimistic removal of the last order).
    if (queryResult.isFetching && !orders.length && !deeplinkedOrder) return <OpenOrdersSkeleton />;

    return (
        <>
            <ListInPage<PolymarketOpenOrderDetail>
                queryResult={queryResult}
                VirtualListProps={{
                    listKey: `polymarket-open-orders`,
                    computeItemKey: (index, item) => `${item.id}-${index}`,
                    itemContent: getItemContent,
                    context: {
                        footerText: <Trans>No more orders</Trans>,
                    },
                }}
                NoResultsFallbackProps={{
                    className: 'px-4',
                    icon: <BetHistoryEmptyIcon className="h-[128px] w-[160px] text-third" />,
                    message: (
                        <BetEmptyState message={<Trans>No open orders</Trans>} proxyAddress={account.proxyAddress} />
                    ),
                }}
            />
            {deeplinkedOrder ? (
                // Rendered at page level (outside the virtual list) so virtua recycling
                // off-screen rows cannot unmount the confirmation.
                <CancelPolymarketOrderModal
                    {...toCancelModalProps(deeplinkedOrder)}
                    open
                    onOpenChange={(next) => {
                        if (!next) setDeeplinkedOrder(null);
                    }}
                    onCancelled={() => void closeFireflyWallet().catch(() => undefined)}
                />
            ) : null}
        </>
    );
}

function getItemContent(_index: number, item: PolymarketOpenOrderDetail) {
    return <OpenOrderItem item={item} />;
}

// Presentation values shared by the row body and every cancel-confirmation call site
// (inline row trigger + deep-link auto-open), so both render identical numbers.
function resolveOrderDisplay(item: PolymarketOpenOrderDetail) {
    const filled = safe(item.size_matched, 0).toString();
    const size = safe(item.original_size, 0).toString();
    return {
        marketLabel: item.title || '-',
        outcome: item.outcome || '-',
        filled,
        size,
        sharesText: `${formatTokenItemAmount(filled, 0)} / ${formatTokenItemAmount(size, 0, BigNumber.ROUND_CEIL)}`,
        priceText: formatPriceToCents(item.price),
        totalUsd: multipliedBy(safe(item.price, 0), safe(item.original_size, 0)).toNumber(),
    };
}

function toCancelModalProps(item: PolymarketOpenOrderDetail) {
    const { marketLabel, outcome, filled, size, priceText, totalUsd } = resolveOrderDisplay(item);
    return {
        proxyAddress: item.maker_address,
        orderId: item.id,
        marketTitle: marketLabel,
        marketOutcome: outcome,
        amountShares: size,
        matchedShares: filled,
        avgPrice: priceText,
        amountUsd: String(totalUsd),
    };
}

function OpenOrderItem({ item }: { item: PolymarketOpenOrderDetail }) {
    const locale = useLocale();
    const proxyAddress = item.maker_address;
    const { marketLabel, outcome, sharesText, priceText, totalUsd } = resolveOrderDisplay(item);
    const sideRaw = String(item.side || '').toLowerCase();
    const isSell = sideRaw.includes('sell');
    const isBuy = sideRaw.includes('buy');
    const sideLabel = isSell ? <Trans>Sell</Trans> : isBuy ? <Trans>Buy</Trans> : sideRaw ? sideRaw : '-';

    // DAY_ET orders expire; GTC ('0') has no expiry. Expired-but-uncleaned orders
    // stay listed (matching the official site) but are dimmed and marked Expired.
    const expiresAt = resolveOpenOrderExpiresAt(item);
    const isExpired = expiresAt !== undefined && expiresAt * 1000 <= Date.now();
    // Named to match the picker's placeholder so lingui reuses its catalog entry.
    const dayEtDateText = expiresAt === undefined || isExpired ? null : formatExpirationEtDate(expiresAt, locale);

    const navigateToDetail = async () => {
        const result = await polymarketGammaEndpoint.getMarketByConditionId(item.market);
        const eventSlug = result.ok ? result.data?.events?.[0]?.slug : undefined;
        if (!eventSlug) {
            enqueueErrorMessage(<Trans>Unable to open this market.</Trans>);
            return;
        }
        iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
            path: `/polymarket/event/${encodeURIComponent(eventSlug)}`,
        });
    };

    return (
        <div className="w-full space-y-3 p-4">
            <button
                type="button"
                className={classNames('w-full space-y-3 text-left', { 'opacity-60': isExpired })}
                onClick={navigateToDetail}
            >
                <div className="flex w-full items-center gap-2">
                    <div className="size-6 min-w-0 shrink-0 overflow-hidden rounded-md bg-lightBg">
                        <Image
                            width={24}
                            height={24}
                            src={item.icon}
                            alt={item.title}
                            fallback={betImageFallback}
                            className="size-full object-cover"
                        />
                    </div>
                    <div className="line-clamp-2 min-w-0 text-sm font-semibold leading-5 text-main">{marketLabel}</div>
                </div>

                <div className="w-full space-y-2">
                    <div className="grid w-full grid-cols-2 gap-2">
                        <div className="flex flex-col">
                            <div className={classNames('font-bedstead text-sm font-bold leading-5')}>
                                <span className="capitalize">{sideLabel}</span>-
                                <span className={classNames(isSell ? 'text-danger' : 'text-success')}>{outcome}</span>
                            </div>
                            <div className="text-xs leading-4 text-second">
                                <Trans>Outcome</Trans>
                            </div>
                        </div>
                        <div className="flex flex-col">
                            <div className="text-sm font-semibold leading-5 text-main">
                                {formatTokenUSD(totalUsd, { minDisplay: 0.01 })}
                            </div>
                            <div className="text-xs leading-4 text-second">
                                <Trans>Total</Trans>
                            </div>
                        </div>
                    </div>
                    <div className="grid w-full grid-cols-2 gap-2">
                        <div className="flex flex-col">
                            <div className="text-sm font-semibold leading-5 text-main">{priceText}</div>
                            <div className="text-xs leading-4 text-second">
                                <Trans>Price</Trans>
                            </div>
                        </div>
                        <div className="flex flex-col">
                            <div className="text-sm font-semibold leading-5 text-main">{sharesText}</div>
                            <div className="text-xs leading-4 text-second">
                                <Trans>Shares</Trans>
                            </div>
                        </div>
                    </div>
                </div>
            </button>

            <CancelPolymarketOrderModal {...toCancelModalProps(item)}>
                <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className={classNames('h-10 w-full rounded-[10px] border-third text-main active:scale-[0.99]')}
                    onClick={() =>
                        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_ORDER_CANCEL_CLICK, {
                            proxy_wallet_address: proxyAddress,
                            market_title: marketLabel,
                            market_outcome: outcome,
                        })
                    }
                >
                    <Trans>Cancel</Trans>
                </Button>
            </CancelPolymarketOrderModal>

            {expiresAt !== undefined ? (
                <div className="text-center text-xs leading-4 text-second">
                    {isExpired ? (
                        <Trans>Expired</Trans>
                    ) : (
                        dayEtDateText && <Trans>Order expires at {dayEtDateText} ET.</Trans>
                    )}
                </div>
            ) : null}
        </div>
    );
}

function CancelPolymarketOrderModal({
    proxyAddress,
    orderId,
    marketTitle,
    marketOutcome,
    amountShares,
    matchedShares,
    avgPrice,
    amountUsd,
    children,
    open: openProp,
    onOpenChange,
    onCancelled,
}: {
    proxyAddress: string;
    orderId: string;
    marketTitle: string;
    marketOutcome: string;
    amountShares: string;
    matchedShares: string;
    avgPrice: string;
    amountUsd: string;
    children?: ReactNode;
    /** Controlled mode (deep-link auto-open): render open without a trigger. */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Fires only after a successful cancel — used to auto-collapse the wallet drawer. */
    onCancelled?: () => void;
}) {
    const queryClient = useQueryClient();
    const [internalOpen, setInternalOpen] = useState(false);

    const open = openProp ?? internalOpen;
    const handleOpenChange = useCallback(
        (next: boolean) => {
            if (openProp === undefined) setInternalOpen(next);
            else onOpenChange?.(next);
        },
        [openProp, onOpenChange],
    );

    interface OpenOrdersPage {
        list: PolymarketOpenOrderDetail[];
        cursor: string | null;
    }
    const openOrdersQueryKey = ['polymarket-open-orders', proxyAddress.toLowerCase()] as const;

    const { mutateAsync, isPending } = useMutation({
        mutationKey: ['polymarket-cancel-order', proxyAddress.toLowerCase(), orderId],
        async mutationFn() {
            return getFireflyEndpoint().cancelPolymarketOrder(orderId);
        },
        onMutate() {
            closeAllSnackbars();
            enqueueLoadingMessage(<Trans>Cancelling order...</Trans>, { toastId: 'cancel-order' });

            const previous = queryClient.getQueryData<InfiniteData<OpenOrdersPage>>(openOrdersQueryKey);
            queryClient.setQueryData<InfiniteData<OpenOrdersPage>>(openOrdersQueryKey, (old) => {
                if (!old) return old;
                return {
                    ...old,
                    pages: old.pages.map((p) => ({ ...p, list: (p.list ?? []).filter((x) => x.id !== orderId) })),
                };
            });
            return { previous };
        },
        onSuccess() {
            closeSnackbar('cancel-order');
            enqueueSuccessMessage(<Trans>Order cancelled</Trans>);
            // Tell the host page to refresh its open-orders list. Applies to both the
            // inline row trigger and the deep-link auto-opened confirmation.
            iframeBridgeProvider
                .request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
                    type: 'POLYMARKET_ORDER_CANCELLED',
                    data: { orderId },
                })
                .catch(() => undefined);
        },
        onError(error) {
            closeSnackbar('cancel-order');
            enqueueErrorMessage(<Trans>Failed to cancel order</Trans>, {
                description: error?.message ?? String(error),
            });
        },
    });

    return (
        <DialogOrDrawer open={open} onOpenChange={handleOpenChange}>
            {children ? <DialogOrDrawerTrigger asChild>{children}</DialogOrDrawerTrigger> : null}
            <DialogOrDrawerContent>
                <div className="flex w-full items-center justify-between py-6">
                    <DialogOrDrawerTitle className="text-left text-xl font-semibold leading-6 text-main">
                        <Trans>Cancel order?</Trans>
                    </DialogOrDrawerTitle>
                </div>

                <div className="w-full text-left text-base font-medium leading-5 text-main">
                    <Trans>
                        Are you sure you want to cancel this order?
                        <br />
                        Once cancelled, it cannot be restored.
                    </Trans>
                </div>

                <DialogOrDrawerFooter className="grid w-full grid-cols-2 gap-4">
                    <DialogOrDrawerClose asChild>
                        <Button
                            variant="outline"
                            size="lg"
                            className="h-12 w-full rounded-full border-main text-main"
                            disabled={isPending}
                        >
                            <Trans>Skip</Trans>
                        </Button>
                    </DialogOrDrawerClose>
                    <Button
                        variant="primary"
                        size="lg"
                        className="h-12 w-full rounded-full"
                        loading={isPending}
                        onClick={async () => {
                            captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_ORDER_CANCEL_CONFIRM_CLICK, {
                                proxy_wallet_address: proxyAddress,
                                market_title: marketTitle,
                                market_outcome: marketOutcome,
                                amount_shares: amountShares,
                                matched_shares: matchedShares,
                                avg_price: avgPrice,
                                amount_usd: amountUsd,
                            });
                            await mutateAsync();
                            onCancelled?.();
                            handleOpenChange(false);
                        }}
                    >
                        <Trans>Confirm</Trans>
                    </Button>
                </DialogOrDrawerFooter>
            </DialogOrDrawerContent>
        </DialogOrDrawer>
    );
}
