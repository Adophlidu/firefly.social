import betImageFallback from '@dimensiondev/assets/bet-image-fallback.svg?url';
import RandomIcon from '@dimensiondev/assets/random-firefly.svg';
import type { Locale } from '@dimensiondev/enums';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { TransferVerticalIcon } from '@dimensiondev/icons/TransferVerticalIcon';
import {
    type FireflyWalletPositionOperationSellData,
    IframeBridgeMethod,
    iframeBridgeProvider,
} from '@dimensiondev/iframe-bridge';
import {
    type MarketPriceChangeData,
    MarketsWebSocketProvider,
} from '@dimensiondev/polymarket/MarketsWebSocketProvider';
import { getPolymarketOutcomeIds } from '@dimensiondev/polymarket/outcomeIds';
import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { cn } from '@dimensiondev/utils/cn';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { createWagmiPublicClient } from '@dimensiondev/web3/actions/createWagmiPublicClient';
import { resolvePublicRpcUrl } from '@dimensiondev/web3/utils/resolvePublicRpcUrl';
import { useLingui } from '@lingui/react';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { BigNumber } from 'bignumber.js';
import { first, isArray, isObject, isUndefined, last } from 'lodash-es';
import { type ReactNode, useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import type { Address } from 'viem';
import { polygon } from 'viem/chains';

import { BetEventLoading } from '#/components/Bet/BetEventLoading.js';
import { BuyLimitForm, BuyMarketForm } from '#/components/Bet/BuyForm.js';
import { SellLimitForm, SellMarketForm } from '#/components/Bet/SellForm.js';
import { Button } from '#/components/Button.js';
import { Image } from '#/components/Image.js';
import { BOLD_TAB_ITEM_CLASS_NAME, BOLD_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';
import { InvalidPolymarketAccountError, MarketNotFoundError } from '#/constants/error.js';
import { meetsPolymarketMarketBuyMinimum } from '#/constants/polymarket.js';
import { clearBetDepositReturn } from '#/helpers/betDepositReturn.js';
import { type BetOrderDraft, toBetDepositSearch } from '#/helpers/betEventSearch.js';
import {
    closeAllSnackbars,
    closeSnackbar,
    enqueueErrorMessage,
    enqueueLoadingMessage,
    enqueueSuccessMessage,
} from '#/helpers/enqueueMessage.js';
import { getErrorMessage } from '#/helpers/getErrorMessage.js';
import { optimisticAddBalance, optimisticSubtractBalance } from '#/helpers/polymarketBalanceCache.js';
import {
    applyMarketSellToBalanceData,
    getPolymarketProfileBalanceQueryKey,
    type PolymarketBalanceCacheData,
} from '#/helpers/polymarketBalanceCorrections.js';
import {
    BET_LIMIT_EXPIRATION_RULES,
    BetLimitExpirationRule,
    nextMidnightEtUnixSeconds,
    type PolymarketLimitOrderType,
} from '#/helpers/polymarketExpiration.js';
import { computePolymarketAvgFillPrice } from '#/helpers/polymarketFillPrice.js';
import {
    getPositionsQueryKeys,
    markSoldPosition,
    optimisticAddPosition,
    optimisticSubtractPositionShares,
    optimisticUpdatePositionShares,
} from '#/helpers/polymarketPositionsCache.js';
import { computePolymarketMarketBuyFeeUsd, parsePolymarketTakerFeeRate } from '#/helpers/polymarketTakerFee.js';
import { resolveBetEventPageConfig } from '#/helpers/resolveBetEventPageConfig.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useIsPolymarketAccountLoading } from '#/hooks/bet/useIsPolymarketAccountLoading.js';
import { useOpenBetDeposit } from '#/hooks/bet/useOpenBetDeposit.js';
import { useIsBetsBlocked } from '#/hooks/useGeoblock.js';
import { logger } from '#/lib/Logger.js';
import { polymarketGammaEndpoint } from '#/providers/polymarket/gamma.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

enum OrderType {
    Market = 'Market',
    Limit = 'Limit',
}

enum Side {
    Buy = 'buy',
    Sell = 'sell',
}

const NO_NEW_BETS_ACCEPTED_ERROR_CODE = 'NO_NEW_BETS_ACCEPTED';
const PLACE_ORDER_TOAST_ID = 'place-order';

function useBetEventQueryParams() {
    const navigate = useNavigate();
    const location = useLocation();
    const pathname = location.pathname;
    const searchParams = location.search as Record<string, string | undefined>;
    const [isPending, startTransition] = useTransition();

    const parseSide = (v: string | null | undefined): Side => (v === Side.Sell ? Side.Sell : Side.Buy);
    const parseOrderType = (v: string | null | undefined): OrderType => {
        if (!v) return OrderType.Market;
        return v.toLowerCase() === 'limit' ? OrderType.Limit : OrderType.Market;
    };
    const parseOutcomeIndex = (v: string | null | undefined): number => {
        const n = v ? Number.parseInt(v, 10) : 0;
        return Number.isFinite(n) && n >= 0 ? n : 0;
    };
    const parseExpiration = (v: string | null | undefined): BetLimitExpirationRule => {
        if (v?.toLowerCase() === 'day_et') return BetLimitExpirationRule.DAY_ET;
        return BetLimitExpirationRule.GTC;
    };

    const [side, setSide] = useState<Side>(() => parseSide(searchParams?.side));
    const [orderType, setOrderType] = useState<OrderType>(() => parseOrderType(searchParams?.type));
    const [outcome, setOutcome] = useState<number>(() => parseOutcomeIndex(searchParams?.outcome));
    const [expiration, setExpiration] = useState<BetLimitExpirationRule>(() =>
        parseExpiration(searchParams?.expiration),
    );

    // Keep local optimistic state in sync with URL changes (back/forward, external navigation).
    // Wrapped in startTransition to avoid Suspense fallback flash when external URL
    // changes cause form components with useSuspenseQuery to mount.
    useEffect(() => {
        startTransition(() => {
            setSide(parseSide(searchParams?.side));
            setOrderType(parseOrderType(searchParams?.type));
            setOutcome(parseOutcomeIndex(searchParams?.outcome));
            setExpiration(parseExpiration(searchParams?.expiration));
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [JSON.stringify(searchParams)]);

    const setQueryParams = (
        patch: Partial<{ side: Side; orderType: OrderType; outcome: number; expiration: BetLimitExpirationRule }>,
    ) => {
        const nextSide = patch.side ?? side;
        const nextOrderType = patch.orderType ?? orderType;
        const nextOutcome = patch.outcome ?? outcome;
        const nextExpiration = patch.expiration ?? expiration;
        const funding = searchParams?.funding;

        // Wrap state updates and navigation in startTransition to prevent Suspense
        // fallback flash when switching Buy/Sell or Market/Limit — newly mounted form
        // components use useSuspenseQuery which can trigger the Suspense boundary.
        startTransition(() => {
            if (patch.side !== undefined) setSide(nextSide);
            if (patch.orderType !== undefined) setOrderType(nextOrderType);
            if (patch.outcome !== undefined) setOutcome(nextOutcome);
            if (patch.expiration !== undefined) setExpiration(nextExpiration);

            navigate({
                to: pathname,
                search: {
                    side: nextSide,
                    type: nextOrderType.toLowerCase(),
                    outcome: String(nextOutcome),
                    expiration: nextExpiration.toLowerCase(),
                    ...(funding === undefined ? null : { funding }),
                },
                replace: true,
                resetScroll: false,
            });
        });
    };

    const priceFromUrl =
        !isUndefined(searchParams?.limitPrice) && !Number.isNaN(Number(searchParams.limitPrice))
            ? Number.parseFloat(searchParams.limitPrice)
            : undefined;

    return { side, orderType, outcome, expiration, priceFromUrl, setQueryParams, isPending };
}

export default function BetEventClient({ id }: { id: string }) {
    // No predict account is not an error here: the order form still shows, and a deposit creates it.
    const accountQuery = useQuery({
        ...getPolymarketAccountQueryOptions(),
        throwOnError: (error, query) =>
            query.state.data === undefined && !(error instanceof InvalidPolymarketAccountError),
    });
    const isAccountLoading = useIsPolymarketAccountLoading(accountQuery);

    if (isAccountLoading) return <BetEventLoading />;
    return <BetEventContent id={id} proxyAddress={(accountQuery.data?.proxyAddress as Address | undefined) ?? null} />;
}

function BetEventContent({ id, proxyAddress }: { id: string; proxyAddress: Address | null }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { i18n } = useLingui();
    const searchParams = location.search as Record<string, string | undefined>;
    const paramEventSlug = searchParams?.eventSlug ?? '';
    const fallbackConditionId = searchParams?.conditionId ?? '';
    const {
        side,
        orderType,
        outcome: selectedOutcomeIndex,
        expiration,
        priceFromUrl,
        setQueryParams,
    } = useBetEventQueryParams();
    const queryClient = useQueryClient();
    const openBetDeposit = useOpenBetDeposit();
    const { isBlocked: isBetsBlocked } = useIsBetsBlocked();
    const [prices, setPrices] = useState<MarketPriceChangeData[]>();

    const { data } = useSuspenseQuery({
        queryKey: ['polymarketGammaEndpoint', id, paramEventSlug, fallbackConditionId, i18n.locale],
        async queryFn() {
            const result = await polymarketGammaEndpoint.getMarketBySlug(id);
            const eventSlugToTry = first(result?.data?.events)?.slug || paramEventSlug || id;
            const parentEvent = await runInSafeAsync(() =>
                getFireflyEndpoint().getPolymarketEventBySlug(eventSlugToTry, i18n.locale as Locale),
            );
            if (result.ok)
                return {
                    ...result,
                    data: {
                        ...result.data,
                        parentEvent,
                    },
                };

            // Fallback: resolve market via event slug + conditionId (from Positions).
            // Try fallbackEventSlug first, then id itself (in case id is an event slug).
            const markets = parentEvent?.markets || [];
            const matched =
                markets.find((m) => m?.conditionId === fallbackConditionId) ?? markets.find((m) => Boolean(m?.slug));
            if (matched) {
                return {
                    ok: true,
                    status: 200,
                    data: {
                        ...matched,
                        parentEvent,
                    },
                };
            }

            throw new MarketNotFoundError();
        },
        select(result) {
            const market = result.data;
            if (!market) return market;
            const outcomes = parseJson<string[]>(market.outcomes) ?? [];
            const tokenIds = getPolymarketOutcomeIds(market);
            const outcomePrices = parseJson<Array<string | number>>(market.outcomePrices) ?? [];
            const outcomeOptions = outcomes.map((outcome, index) => {
                const raw = outcomePrices[index];
                const p = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number.parseFloat(raw) : NaN;
                const price = Number.isFinite(p) && p > 0 && p < 1 ? p : 0.5;
                return { outcome, bestBid: price, bestAsk: price };
            });
            const resolvedImage = market.image || market.parentEvent?.image || null;
            return {
                ...market,
                resolvedImage,
                parsedOutcomes: outcomes,
                parsedTokenIds: tokenIds,
                parsedOutcomePrices: outcomePrices,
                outcomeOptions,
            };
        },
    });

    const { data: orderBooks } = useQuery({
        queryKey: ['polymarketOrderBooks', data?.parsedTokenIds],
        enabled: data?.parsedTokenIds?.length > 0,
        staleTime: 1000 * 60 * 5, // 5 minutes
        queryFn: async ({ signal }) => {
            return getFireflyEndpoint().getPolymarketOrderBooks(data?.parsedTokenIds || [], signal);
        },
    });

    const outcomeOptions = useMemo(() => {
        return (data?.outcomeOptions ?? []).map((option, index) => {
            const id = data?.parsedTokenIds?.[index];
            if (!id) return option;

            if (!!orderBooks?.length && !prices?.length) {
                const orderBook = orderBooks.find((book) => book.asset_id === id);
                if (orderBook) {
                    return {
                        ...option,
                        bestAsk: !orderBook.asks.length ? 0 : Number.parseFloat(last(orderBook.asks)?.price ?? '0'),
                        bestBid: !orderBook.bids.length ? 0 : Number.parseFloat(last(orderBook.bids)?.price ?? '0'),
                    };
                }
            }

            const priceData = prices?.find((p) => p.asset_id === id);
            if (!priceData) return option;

            return {
                ...option,
                bestAsk: Number.parseFloat(priceData.best_ask),
                bestBid: Number.parseFloat(priceData.best_bid),
            };
        });
    }, [data?.outcomeOptions, data?.parsedTokenIds, prices, orderBooks]);
    const pageConfig = useMemo(
        () => (data?.parentEvent ? resolveBetEventPageConfig(data.parentEvent, data.conditionId) : null),
        [data],
    );

    const tokenIds = data?.parsedTokenIds ?? [];
    const safeOutcomeIndex = Math.min(
        Math.max(selectedOutcomeIndex, 0),
        Math.max(Math.min(tokenIds.length - 1, outcomeOptions.length - 1), 0),
    );
    const selectedTokenId = tokenIds[safeOutcomeIndex];
    const conditionId = data?.conditionId;
    const orderPriceMinTickSize =
        typeof data?.orderPriceMinTickSize === 'number' && Number.isFinite(data.orderPriceMinTickSize)
            ? data.orderPriceMinTickSize
            : null;

    const outcomePrices = outcomeOptions[safeOutcomeIndex];
    const fallbackOutcome = outcomeOptions[safeOutcomeIndex]?.outcome ?? '';
    const outcome =
        (safeOutcomeIndex === 0
            ? pageConfig?.leftTitle
            : safeOutcomeIndex === 1
              ? pageConfig?.rightTitle
              : undefined) || fallbackOutcome;
    // Market/section name (e.g. "总局数" / "Match Winner"); separator is locale-aware.
    const headerOutcome = pageConfig?.marketName
        ? `${pageConfig.marketName}${/^(zh|ja|ko)/i.test(i18n.locale) ? '：' : ': '}${outcome}`
        : pageConfig?.selectedOutcomeTitle || outcome;

    // Fire buy/sell open success events when market data loads or side changes
    useEffect(() => {
        if (!data?.slug) return;
        const ctx = {
            proxy_wallet_address: proxyAddress ?? '',
            event_slug: data.parentEvent?.slug || paramEventSlug,
            event_title: data.parentEvent?.title || '',
            market_slug: data.slug,
            market_title: data.question || '',
            market_group_item_name: data.groupItemTitle || undefined,
            market_outcome: outcome,
        };
        if (side === Side.Buy) {
            captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_MARKET_BUY_OPEN_SUCCESS, ctx);
        } else if (side === Side.Sell) {
            captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_POSITION_SELL_OPEN_SUCCESS, ctx);
        }
    }, [
        side,
        data.slug,
        data.parentEvent?.slug,
        data.parentEvent?.title,
        data.question,
        data.groupItemTitle,
        proxyAddress,
        paramEventSlug,
        outcome,
    ]);

    const outcomeAvgPriceForFee = useMemo(() => {
        const raw = data?.parsedOutcomePrices?.[safeOutcomeIndex];
        const p = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number.parseFloat(String(raw)) : NaN;
        return Number.isFinite(p) && p > 0 && p < 1 ? p : 0.5;
    }, [data?.parsedOutcomePrices, safeOutcomeIndex]);
    // Use outcomePrices directly (single source of truth for UI display + defaults).

    const submitDisabledReason: ReactNode | null = useMemo((): ReactNode | null => {
        if (data?.closed === true) {
            return <Trans>The market is marked as closed.</Trans>;
        }
        return null;
    }, [data?.closed]);

    const isMarketResolvedOrDisputed = Boolean(submitDisabledReason);

    // Validates the selected expiration rule at click time so the value shown to
    // the user is exactly the one sent to the backend. Returns null (after a
    // toast) when the order must be aborted.
    const buildLimitTif = useCallback((): { orderType: PolymarketLimitOrderType; expiration?: number } | null => {
        if (!BET_LIMIT_EXPIRATION_RULES.includes(expiration)) {
            enqueueErrorMessage(<Trans>Selected expiration rule is no longer available. Please select again.</Trans>);
            return null;
        }
        if (expiration === BetLimitExpirationRule.DAY_ET) {
            const dayEtExpiration = nextMidnightEtUnixSeconds();
            if (dayEtExpiration === null) {
                enqueueErrorMessage(<Trans>Failed to calculate expiration time. Please retry.</Trans>);
                return null;
            }
            return { orderType: 'DAY_ET', expiration: dayEtExpiration };
        }
        return { orderType: 'GTC' };
    }, [expiration]);

    const { mutateAsync: placeOrder, isPending } = useMutation({
        mutationKey: ['polymarket-place-order', id, safeOutcomeIndex, orderType],
        async mutationFn(args: {
            side: 'BUY' | 'SELL';
            amount: number;
            overrideLimitPrice?: number;
            fullSell?: boolean;
            /** Limit-order time-in-force; computed and validated in buildLimitTif at click time. */
            tif?: { orderType: PolymarketLimitOrderType; expiration?: number };
        }) {
            if (isMarketResolvedOrDisputed) throw new Error(NO_NEW_BETS_ACCEPTED_ERROR_CODE);
            const tokenId = tokenIds[safeOutcomeIndex];
            if (!tokenId) throw new Error('Missing tokenId for selected outcome');
            const amountNum = args.amount;
            if (!Number.isFinite(amountNum) || amountNum <= 0) throw new Error('Invalid amount');

            if (orderType === OrderType.Limit) {
                const bestAsk = outcomeOptions[safeOutcomeIndex]?.bestAsk;
                const bestBid = outcomeOptions[safeOutcomeIndex]?.bestBid;
                const fallbackLimitPrice = Number(args.side === 'BUY' ? bestAsk : bestBid);
                const limitPrice = args.overrideLimitPrice ?? fallbackLimitPrice;
                if (!Number.isFinite(limitPrice) || limitPrice <= 0) throw new Error('Invalid limit price');
                return getFireflyEndpoint().createPolymarketLimitOrder({
                    tokenId,
                    side: args.side,
                    amount: amountNum,
                    price: limitPrice,
                    orderType: args.tif?.orderType ?? 'GTC',
                    ...(args.tif?.expiration !== undefined ? { expiration: args.tif.expiration } : null),
                });
            }

            if (args.side === 'BUY' && !meetsPolymarketMarketBuyMinimum(amountNum)) {
                throw new Error('Minimum $2 required');
            }

            const order = await getFireflyEndpoint().createPolymarketMarketOrder({
                tokenId,
                side: args.side,
                amount: amountNum,
            });
            for (const hash of order?.transactionsHashes ?? []) {
                const client = createWagmiPublicClient(polygon.id, resolvePublicRpcUrl(polygon.id));
                await client.waitForTransactionReceipt({ hash: hash as `0x${string}` });
            }

            return order;
        },
        onMutate() {
            closeAllSnackbars();
            enqueueLoadingMessage(<Trans>Placing order...</Trans>, { toastId: PLACE_ORDER_TOAST_ID });
        },
        async onSuccess(_data, variables) {
            closeSnackbar(PLACE_ORDER_TOAST_ID);
            const isLimitOrder = variables.overrideLimitPrice !== undefined;
            if (variables.side === 'BUY') {
                captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_MARKET_BUY_SUCCESS, {
                    event_slug: data.parentEvent?.slug || paramEventSlug,
                    event_title: data.parentEvent?.title || '',
                    market_slug: data.slug || id,
                    market_title: data.question || '',
                    market_group_item_name: data.groupItemTitle || undefined,
                    market_outcome: outcome,
                    proxy_wallet_address: proxyAddress ?? '',
                    order_type: isLimitOrder ? 'limit' : 'market',
                    amount: String(variables.amount),
                });
            }

            if (isLimitOrder) {
                enqueueSuccessMessage(<Trans>Order placed</Trans>);
            } else if (variables?.side === 'SELL') {
                enqueueSuccessMessage(
                    <>
                        <Trans>Sold</Trans> {outcome}
                    </>,
                );
            } else {
                enqueueSuccessMessage(
                    <>
                        <Trans>Bought</Trans> {outcome}
                    </>,
                );
            }

            // 0. Latch the sold-value correction (FW-8145) before any await below — an
            // in-flight balance fetch committing mid-yield would get the proceeds
            // double-added. Rapid multi-sells can clear a sibling correction early —
            // bounded, self-healing.
            if (!isLimitOrder && proxyAddress && variables?.side === 'SELL' && conditionId) {
                const soldShares = BigNumber(variables.amount ?? 0);
                const sellPrice = variables.overrideLimitPrice ?? outcomePrices?.bestBid ?? 0;
                queryClient.setQueryData<PolymarketBalanceCacheData>(
                    getPolymarketProfileBalanceQueryKey(proxyAddress),
                    (old) =>
                        applyMarketSellToBalanceData(old, {
                            wallet: proxyAddress,
                            proceedsUsd: soldShares.times(sellPrice).toNumber(),
                            soldValueUsd: soldShares.times(outcomeAvgPriceForFee).toNumber(),
                        }),
                );
            }

            // 1. Optimistically update Positions list first (before navigation)
            const outcomeLabel = (outcomeOptions[safeOutcomeIndex]?.outcome ?? '').toString().toLowerCase();

            if (proxyAddress && isLimitOrder) {
                queryClient.invalidateQueries({
                    queryKey: ['polymarket-open-orders', proxyAddress.toLowerCase()],
                });
            }

            if (!isLimitOrder && proxyAddress && variables?.side === 'SELL' && conditionId) {
                const soldShares = BigNumber(variables.amount ?? 0);
                const matcher = { conditionId, tokenId: selectedTokenId, outcomeLabel };
                const positionsQueryKeys = getPositionsQueryKeys(proxyAddress);
                // Cancel in-flight positions refetches so they don't overwrite the optimistic
                // update below (a fetch started on /bet may still resolve after navigation).
                await queryClient.cancelQueries({ queryKey: positionsQueryKeys.current, exact: true });
                const { positionRemoved } = optimisticSubtractPositionShares(queryClient, {
                    proxyAddress,
                    matcher,
                    sharesToSubtract: soldShares,
                });
                if (variables.fullSell || positionRemoved) {
                    markSoldPosition(queryClient, {
                        proxyAddress,
                        matcher,
                    });
                }
                // Refetch in the background so the Positions list converges with the backend.
                // type: 'all' — the positions query has no active observers on this page.
                // If the backend hasn't indexed the sell yet, the sold marker above keeps
                // the position hidden (filterSoldPositions in Positions.tsx).
                queryClient.refetchQueries({ queryKey: positionsQueryKeys.current, exact: true, type: 'all' });
            }

            if (!isLimitOrder && proxyAddress && variables?.side === 'BUY' && conditionId && selectedTokenId) {
                const makingAmount = BigNumber(_data?.makingAmount ?? 0);
                const boughtShares = makingAmount;
                // Real executed fill price (USDC spent ÷ shares filled) — falls back to the
                // order-book best ask when the response lacks usable amounts. The fill price is
                // preferred because bestAsk can be undefined when the price feed isn't loaded at
                // fill time, which previously left the optimistic position stuck at "0¢" (FW-7984).
                const fillPrice = computePolymarketAvgFillPrice(_data?.takingAmount, _data?.makingAmount);
                const purchasePrice = variables.overrideLimitPrice ?? fillPrice ?? outcomePrices?.bestAsk ?? 0;

                if (boughtShares.isFinite() && boughtShares.gt(0)) {
                    const updated = optimisticUpdatePositionShares(queryClient, {
                        proxyAddress,
                        matcher: { conditionId, tokenId: selectedTokenId, outcomeLabel },
                        shareDelta: boughtShares,
                        purchasePrice,
                        curPrice: outcomePrices?.bestAsk ?? fillPrice,
                    });

                    if (!updated && data) {
                        optimisticAddPosition(queryClient, {
                            proxyAddress,
                            conditionId,
                            tokenId: selectedTokenId,
                            shares: boughtShares,
                            purchasePrice,
                            curPrice: outcomePrices?.bestAsk ?? fillPrice ?? 0,
                            marketData: {
                                title: data.question ?? '',
                                image: data.resolvedImage ?? '',
                                marketSlug: data.slug ?? '',
                                outcomeLabel,
                                eventSlug: data.groupItemTitle,
                            },
                        });
                    }
                }
            }

            // 2. Navigate away to avoid availableShares refetch showing stale data (FW-6800)
            navigate({ to: '/bet', replace: true });

            // 3. Optimistically update balance after navigation
            if (!isLimitOrder && proxyAddress && variables?.side === 'SELL' && conditionId) {
                const soldShares = BigNumber(variables.amount ?? 0);
                const sellPrice = variables.overrideLimitPrice ?? outcomePrices?.bestBid ?? 0;
                const receivedAmount = soldShares.times(sellPrice);
                optimisticAddBalance(queryClient, proxyAddress, receivedAmount);

                // Notify parent page after SELL; the identity lets web positions tabs
                // subtract optimistically while the backend indexes the sell (FW-8150).
                const notifyData: FireflyWalletPositionOperationSellData = {
                    action: 'sell',
                    address: proxyAddress,
                    conditionId,
                    tokenId: selectedTokenId,
                    outcomeLabel,
                    // Executed fill (shares actually sold) over the requested amount.
                    shares: BigNumber(_data?.makingAmount ?? soldShares).toNumber(),
                    fullSell: Boolean(variables.fullSell),
                };
                iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
                    type: 'position-operation',
                    data: notifyData,
                });
            }

            if (proxyAddress && variables?.side === 'BUY') {
                const feeRateBn = parsePolymarketTakerFeeRate(data?.feesEnabled, data?.feeSchedule);
                let spentWithFee: BigNumber;
                if (variables.overrideLimitPrice !== undefined) {
                    const shares = BigNumber(variables.amount ?? 0);
                    const lp = BigNumber(variables.overrideLimitPrice);
                    spentWithFee = shares.times(lp);
                } else {
                    const amt = BigNumber(variables.amount ?? 0);
                    const raw = data?.parsedOutcomePrices?.[safeOutcomeIndex];
                    const p =
                        typeof raw === 'number' ? raw : typeof raw === 'string' ? Number.parseFloat(String(raw)) : NaN;
                    const avgP = Number.isFinite(p) && p > 0 && p < 1 ? p : 0.5;
                    const fee = computePolymarketMarketBuyFeeUsd(amt, feeRateBn, avgP);
                    spentWithFee = amt.plus(fee);
                }
                optimisticSubtractBalance(queryClient, proxyAddress, spentWithFee);

                // Notify parent page after BUY
                iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
                    type: 'position-operation',
                    data: { action: 'buy', address: proxyAddress },
                });
            }
        },
        onError(error: unknown, variables) {
            closeSnackbar(PLACE_ORDER_TOAST_ID);
            const message = getErrorMessage(error);
            if (message === NO_NEW_BETS_ACCEPTED_ERROR_CODE) {
                return;
            }
            if (variables?.side === 'SELL') {
                enqueueErrorMessage(
                    <>
                        <Trans>Failed to place sell order. </Trans>
                        {message}
                    </>,
                );
            } else {
                enqueueErrorMessage(
                    <>
                        <Trans>Failed to place buy order. </Trans>
                        {message}
                    </>,
                );
            }
        },
    });

    useEffect(() => {
        clearBetDepositReturn();
    }, []);
    const fundingPending = !isUndefined(searchParams?.funding);
    const restoredAmount = isUndefined(searchParams?.amount) ? undefined : String(searchParams.amount);
    const restoredShares = isUndefined(searchParams?.shares) ? undefined : String(searchParams.shares);
    const handleDeposit = (draft: BetOrderDraft) => {
        void openBetDeposit({
            pathname: location.pathname,
            search: toBetDepositSearch(
                searchParams,
                { side, orderType, outcome: selectedOutcomeIndex, expiration },
                draft,
            ),
        });
    };

    const firstTokenId = first(tokenIds);
    useEffect(() => {
        if (!firstTokenId) return;

        const provider = new MarketsWebSocketProvider(logger);
        provider.subscribeToMarket([firstTokenId], (message) => {
            if (!message) return;

            if (
                !isArray(message) &&
                isObject(message) &&
                message.event_type === 'price_change' &&
                message.price_changes.length
            ) {
                setPrices(message.price_changes);
            }
        });

        return () => {
            provider.close();
        };
    }, [firstTokenId]);

    let formNode: ReactNode = null;
    const formTelemetryContext = data
        ? {
              event_slug: data.parentEvent?.slug || paramEventSlug,
              event_title: data.parentEvent?.title || '',
              market_slug: data.slug || id,
              market_title: data.question || '',
              market_group_item_name: data.groupItemTitle || undefined,
          }
        : undefined;
    if (selectedTokenId) {
        if (side === Side.Buy) {
            formNode =
                orderType === OrderType.Market ? (
                    <BuyMarketForm
                        proxyAddress={proxyAddress}
                        outcome={outcome}
                        tokenId={selectedTokenId}
                        loading={isPending}
                        submitDisabled={isMarketResolvedOrDisputed}
                        geoRestricted={isBetsBlocked}
                        feesEnabled={data?.feesEnabled}
                        feeSchedule={data?.feeSchedule}
                        outcomeAvgPriceForFee={outcomeAvgPriceForFee}
                        defaultAmount={restoredAmount}
                        onSubmit={(amount) => placeOrder({ side: 'BUY', amount: Number(amount) })}
                        onDeposit={handleDeposit}
                        fundingPending={fundingPending}
                        telemetryContext={formTelemetryContext}
                    />
                ) : (
                    <BuyLimitForm
                        proxyAddress={proxyAddress}
                        outcome={outcome}
                        tokenId={selectedTokenId}
                        defaultLimitPrice={priceFromUrl ?? outcomePrices?.bestAsk}
                        orderPriceMinTickSize={orderPriceMinTickSize}
                        loading={isPending}
                        submitDisabled={isMarketResolvedOrDisputed}
                        geoRestricted={isBetsBlocked}
                        expiration={expiration}
                        onExpirationChange={(rule) => setQueryParams({ expiration: rule })}
                        onSubmit={({ shares, limitPrice }) => {
                            const tif = buildLimitTif();
                            if (!tif) return;
                            return placeOrder({ side: 'BUY', amount: shares, overrideLimitPrice: limitPrice, tif });
                        }}
                        defaultShares={restoredShares}
                        onDeposit={handleDeposit}
                        fundingPending={fundingPending}
                        telemetryContext={formTelemetryContext}
                    />
                );
        } else {
            if (conditionId) {
                formNode =
                    orderType === OrderType.Market ? (
                        <SellMarketForm
                            proxyAddress={proxyAddress}
                            outcome={outcome}
                            tokenId={selectedTokenId}
                            conditionId={conditionId}
                            loading={isPending}
                            submitDisabled={isMarketResolvedOrDisputed}
                            geoRestricted={isBetsBlocked}
                            onSubmit={({ shares, fullSell }) => placeOrder({ side: 'SELL', amount: shares, fullSell })}
                            telemetryContext={formTelemetryContext}
                        />
                    ) : (
                        <SellLimitForm
                            proxyAddress={proxyAddress}
                            outcome={outcome}
                            tokenId={selectedTokenId}
                            conditionId={conditionId}
                            defaultLimitPrice={outcomePrices?.bestBid}
                            orderPriceMinTickSize={orderPriceMinTickSize}
                            expiration={expiration}
                            onExpirationChange={(rule) => setQueryParams({ expiration: rule })}
                            loading={isPending}
                            submitDisabled={isMarketResolvedOrDisputed}
                            geoRestricted={isBetsBlocked}
                            onSubmit={({ shares, limitPrice }) => {
                                const tif = buildLimitTif();
                                if (!tif) return;
                                return placeOrder({
                                    side: 'SELL',
                                    amount: shares,
                                    overrideLimitPrice: limitPrice,
                                    tif,
                                });
                            }}
                            telemetryContext={formTelemetryContext}
                        />
                    );
            }
        }
    }

    return (
        <div className="flex w-full flex-1 flex-col bg-primaryBottom">
            {/* This page keeps the legacy bottom bg; the body went bg-pageBg in #10481. */}
            {submitDisabledReason ? (
                <div className="w-full bg-warn px-3 py-2 text-center text-xs text-white">{submitDisabledReason}</div>
            ) : null}
            <div className="grid w-full grid-cols-[1fr_36px] items-center gap-2 p-4">
                <button
                    type="button"
                    className="grid grid-cols-[40px_1fr] items-center gap-2 text-left"
                    onClick={() => {
                        const eventSlug = paramEventSlug || data?.parentEvent?.slug;
                        iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
                            path: `/polymarket/event/${eventSlug}`,
                        });
                    }}
                >
                    <div className="size-10 rounded-lg bg-lightBg">
                        {pageConfig?.image || data?.resolvedImage ? (
                            <Image
                                src={pageConfig?.image || data?.resolvedImage || ''}
                                fallback={betImageFallback}
                                alt={id}
                                className="size-10 rounded-lg object-cover"
                                width={40}
                                height={40}
                            />
                        ) : (
                            <RandomIcon width={40} height={40} className="rounded-lg outline outline-lightLineSecond" />
                        )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold leading-[18px]">
                        <p className="line-clamp-2 min-h-[18px] w-full text-secondary">
                            {pageConfig?.pageTitle || data?.question || id}
                        </p>
                        <p className="max-h-[18px] w-full truncate text-main">{headerOutcome}</p>
                    </div>
                </button>
                <Button size="icon" variant="ghost" onClick={() => navigate({ to: '/bet', replace: true })}>
                    <CloseIcon width={24} height={24} className="size-6" />
                </Button>
            </div>
            <div className="flex h-8 items-center justify-between px-4">
                <TabBar
                    value={side}
                    onValueChange={(x) => {
                        setQueryParams({ side: x as Side });
                    }}
                >
                    <TabBarList className={BOLD_TAB_LIST_CLASS_NAME}>
                        <TabBarItem value={Side.Buy} className={BOLD_TAB_ITEM_CLASS_NAME}>
                            <Trans>Buy</Trans>
                        </TabBarItem>
                        <TabBarItem value={Side.Sell} className={BOLD_TAB_ITEM_CLASS_NAME}>
                            <Trans>Sell</Trans>
                        </TabBarItem>
                    </TabBarList>
                </TabBar>
                <button
                    className="flex items-center space-x-1 text-sm font-medium"
                    onClick={() => {
                        const nextOrderType = orderType === OrderType.Market ? OrderType.Limit : OrderType.Market;
                        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_MARKET_ORDER_TYPE_CHANGE_CLICK, {
                            event_slug: data?.parentEvent?.slug || paramEventSlug,
                            event_title: data?.parentEvent?.title || '',
                            market_slug: data?.slug || id,
                            market_title: data?.question || '',
                            market_group_item_name: data?.groupItemTitle || undefined,
                            market_outcome: outcome,
                            type: side,
                            proxy_wallet_address: proxyAddress ?? '',
                            order_type: orderType.toLowerCase(),
                            target_order_type: nextOrderType.toLowerCase(),
                        });
                        setQueryParams({
                            orderType: nextOrderType,
                        });
                    }}
                >
                    {orderType === OrderType.Market ? (
                        <span>
                            <Trans>Market</Trans>
                        </span>
                    ) : (
                        <span>
                            <Trans>Limit</Trans>
                        </span>
                    )}{' '}
                    <TransferVerticalIcon width={14} height={14} />
                </button>
            </div>
            <div className="grid w-full grid-cols-2 gap-3 px-4 pt-4">
                {outcomeOptions.map(({ outcome, bestAsk, bestBid }, i) => {
                    const displayPrice = side === Side.Buy ? bestAsk : bestBid;
                    const tokenId = tokenIds[i];
                    const bgColor =
                        i === safeOutcomeIndex
                            ? i === 0
                                ? pageConfig?.leftColor || '#48AD3C'
                                : i === 1
                                  ? pageConfig?.rightColor || '#FF564D'
                                  : '#8B5CF6'
                            : undefined;
                    const outcomeLabel =
                        i === 0
                            ? pageConfig?.leftTitle || outcome
                            : i === 1
                              ? pageConfig?.rightTitle || outcome
                              : outcome;

                    return (
                        <Button
                            key={tokenId ? `${tokenId}-${i}` : `${outcome}-${i}`}
                            variant="secondary"
                            onClick={() => setQueryParams({ outcome: i })}
                            className={cn('min-w-0 justify-start overflow-hidden', bgColor ? 'text-white' : '')}
                            style={
                                bgColor
                                    ? {
                                          backgroundColor: bgColor,
                                      }
                                    : undefined
                            }
                        >
                            <span className="min-w-0 flex-1 truncate text-left">{outcomeLabel}</span>
                            {!isUndefined(displayPrice) ? (
                                <span className="ml-1 shrink-0 whitespace-nowrap">
                                    {removeTrailingZeros(((displayPrice === 1 ? 0 : displayPrice) * 100).toFixed(1))}¢
                                </span>
                            ) : null}
                        </Button>
                    );
                })}
            </div>
            {formNode}
        </div>
    );
}
