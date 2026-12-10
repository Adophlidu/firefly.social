import { AddCircleIcon } from '@dimensiondev/icons/AddCircleIcon';
import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { StarIcon } from '@dimensiondev/icons/StarIcon';
import { SubtractIcon } from '@dimensiondev/icons/SubtractIcon';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import {
    buildPerpsOrderRequest,
    type ComputeMethod,
    formatPerpsBuilderMaxFeeRate,
    getDefaultLeverage,
    isOpenPositionMarginError,
    type PerpsWalletClient,
    resolveValidatedTpSlSubmitPrice,
    validatePerpsPriceInput,
    withPerpsBuilderFee,
} from '@dimensiondev/perps-core';
import {
    canonicalizePerpsPrice,
    canonicalizePerpsSize,
    formatPerpsPercent,
    formatPerpsPrice,
    formatPerpsUsd as formatPerpsUsdValue,
    normalizePerpsSizeInput,
} from '@dimensiondev/perps-core/utils';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsOpenOrdersQueryOptions,
    usePerpsClient,
} from '@dimensiondev/perps-react';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Badge } from '@dimensiondev/ui/Badge';
import { FilterChip, FilterChips } from '@dimensiondev/ui/FilterChips';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';
import { normalizeDecimalInput } from '@dimensiondev/utils/normalizeDecimalInput';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import BigNumber from 'bignumber.js';
import { memo, useEffect, useMemo, useRef, useState } from 'react';

import {
    getPerpsLeveragePositionLimit,
    type PerpsMarginTier,
} from '#/components/Perps/getPerpsLeveragePositionLimit.js';
import { getPerpsOrderNotificationResults } from '#/components/Perps/getPerpsOrderNotificationResults.js';
import { isPerpsReduceOnlyOrderTooLarge } from '#/components/Perps/isPerpsReduceOnlyOrderTooLarge.js';
import { calculateOrderLiquidationPrice, resolveEstimatedFillPrice } from '#/components/Perps/orderLiquidationPrice.js';
import { usePerpsAccountMode } from '#/components/Perps/PerpsAccountModeGuard.js';
import { getPerpsDirectionalAvailableMargin } from '#/components/Perps/perpsAvailableMargin.js';
import { toPerpsCoinDisplayName, toPerpsMarketDisplayName, toRawPerpsCoin } from '#/components/Perps/perpsCoin.js';
import { PerpsPoweredBy } from '#/components/Perps/PerpsPoweredBy.js';
import {
    computePerpsSimpleOrder,
    getPerpsOpenFeeRate,
    getPerpsSimpleDefaultLeverage,
} from '#/components/Perps/perpsSimpleOrder.js';
import { PerpsSimpleSummary, PerpsSimpleTicket } from '#/components/Perps/PerpsSimpleTicket.js';
import {
    type PerpsTicketMode,
    readStoredPerpsTicketMode,
    resolvePerpsTicketMode,
    storePerpsTicketMode,
} from '#/components/Perps/perpsTicketMode.js';
import {
    isPerpsAccountMissingError,
    resolvePerpsOrderErrorMessage,
} from '#/components/Perps/resolvePerpsOrderErrorMessage.js';
import { resolvePerpsOrderOutcome } from '#/components/Perps/resolvePerpsOrderOutcome.js';
import { resolvePerpsPriceInput } from '#/components/Perps/resolvePerpsPriceInput.js';
import { usePerpsAccountValueStream } from '#/components/Perps/usePerpsAccountValueStream.js';
import { usePerpsMarketData } from '#/components/Perps/usePerpsMarketData.js';
import { usePerpsOrderIntentState } from '#/components/Perps/usePerpsOrderIntentState.js';
import { useTpSlField } from '#/components/Perps/useTpSlField.js';
import { useUnifiedCrossMargin } from '#/components/Perps/useUnifiedCrossMargin.js';
import { Drawer, DrawerContent } from '#/components/ui/drawer.js';
import { MIN_HYPERLIQUID_ORDER_VALUE_USDC } from '#/constants/hyperliquid.js';
import { closeFireflyWallet } from '#/helpers/closeFireflyWallet.js';
import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { subscribeToPerpsFavoriteChanges } from '#/helpers/perpsFavoriteSync.js';
import {
    publishPerpsFavoriteChanged,
    publishPerpsMutation,
    publishPerpsMutationStarted,
} from '#/helpers/perpsMutation.js';
import {
    clearPerpsOrderDraft,
    getPerpsDepositWaitDeadline,
    getPerpsMarginShortfall,
    markPerpsOrderDraftReturned,
    readPerpsOrderDraft,
    savePerpsOrderDraft,
} from '#/helpers/perpsOrderDraft.js';
import { subscribeToPerpsPageMarket } from '#/helpers/perpsPageMarketSync.js';
import {
    capturePerpsWalletEvent,
    capturePerpsWalletEventAndWait,
    formatPerpsTelemetryToken,
} from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useOpenPerpsDeposit } from '#/hooks/perps/useOpenPerpsDeposit.js';
import { usePerpsWalletClient } from '#/hooks/perps/usePerpsWalletClient.js';
import { useCachedEvmAddress } from '#/hooks/useCachedWalletAddresses.js';
import { useIsPerpsBlocked } from '#/hooks/useGeoblock.js';
import { perpsFeeConfigQueryOptions } from '#/queries/perpsFeeConfigQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

interface Props {
    coin: string;
    direction: 'buy' | 'sell';
    orderType?: 'market' | 'limit';
    initialLimitPrice?: string;
    requestId?: string;
    favorite?: boolean;
    openId?: string;
}

type MarginMode = 'cross' | 'isolated';
type Sheet = 'margin' | 'leverage' | null;

const DEFAULT_SLIPPAGE = '0.08';

/** The Simple ticket changed the market's leverage, then the order itself failed. */
class PerpsLeverageChangedError extends Error {
    constructor(
        readonly leverage: number,
        cause: unknown,
    ) {
        super(cause instanceof Error ? cause.message : '', { cause });
    }
}

export const PerpsOrderIntentPage = memo(function PerpsOrderIntentPage({
    coin,
    direction: initialDirection,
    orderType: initialOrderType = 'market',
    initialLimitPrice,
    requestId,
    favorite = false,
    openId,
}: Props) {
    const client = usePerpsClient();
    // The guard renders this form before its checks settle; the checks gate the submit button (#11611).
    const { isChecking: isAccountChecking, pendingBuilderFee } = usePerpsAccountMode();
    const { data: feeConfig } = useQuery(perpsFeeConfigQueryOptions());
    const navigate = useNavigate();
    const openPerpsDeposit = useOpenPerpsDeposit();
    const address = useCachedEvmAddress();
    const perpsAddress = address as PerpsAddress | undefined;
    usePerpsAccountValueStream(perpsAddress);
    const { data: walletClient } = usePerpsWalletClient();
    const { isBlocked, isLoading: isGeoblockLoading } = useIsPerpsBlocked();
    const { activeAssetData, coinInfo, dex, rawCoin } = usePerpsMarketData(coin, address ?? undefined);
    const crossMargin = useUnifiedCrossMargin(perpsAddress, rawCoin);
    const coinDisplayName = toPerpsCoinDisplayName(rawCoin);
    const [marginMode, setMarginMode] = useState<MarginMode>('isolated');
    const [leverage, setLeverage] = useState(() => getDefaultLeverage(coinInfo?.maxLeverage));
    // The form as it was before the user left to deposit (#11604), for this opening only: a new intent
    // from the host has a new openId and must not inherit it. Cleared once an order is placed; not on
    // mount, since the account switch after a first deposit can mount this page more than once.
    const draft = useMemo(() => readPerpsOrderDraft({ coin, openId }), [coin, openId]);
    const [sizeUnit, setSizeUnit] = useState<'USDC' | 'coin'>(draft?.sizeUnit ?? 'USDC');
    const [showUnitMenu, setShowUnitMenu] = useState(false);
    const [sizeInput, setSizeInput] = useState(draft?.sizeInput ?? '');
    const [sizePercentage, setSizePercentage] = useState(draft?.sizePercentage ?? 0);
    const {
        direction,
        limitPrice,
        orderType: selectedOrderType,
        setDirection,
        setLimitPrice,
        setOrderType,
    } = usePerpsOrderIntentState({
        direction: draft?.direction ?? initialDirection,
        initialLimitPrice: draft?.limitPrice || initialLimitPrice,
        orderType: draft?.orderType ?? initialOrderType,
        requestId,
    });
    const [selectedReduceOnly, setReduceOnly] = useState(draft?.reduceOnly ?? false);
    const [selectedHasTpSl, setHasTpSl] = useState(draft?.hasTpSl ?? false);
    // Simple ticket: the user types the margin ("amount you put in"), not the position size.
    const [storedTicketMode, setStoredTicketMode] = useState(readStoredPerpsTicketMode);
    const [simpleAmountInput, setSimpleAmountInput] = useState('');
    const [simpleLeverageChoice, setSimpleLeverageChoice] = useState<number>();
    const [sheet, setSheet] = useState<Sheet>(null);
    const [depositWaitOver, setDepositWaitOver] = useState(false);
    const [isFavorite, setIsFavorite] = useState(favorite);
    const handleClose = () => navigate({ to: '/perps', replace: true });
    const handleOpenDeposit = async () => {
        // Keeps what the user set here for when they return from the deposit.
        savePerpsOrderDraft(
            { coin, openId },
            {
                direction,
                sizeInput,
                sizeUnit,
                sizePercentage,
                orderType: selectedOrderType,
                limitPrice,
                reduceOnly: selectedReduceOnly,
                hasTpSl: selectedHasTpSl,
                takeProfitPrice: tpField.priceDisplay,
                stopLossPrice: slField.priceDisplay,
                tpSlMethod: tpField.method,
            },
            available,
        );

        await openPerpsDeposit(perpsAddress);
    };
    const queryAddress = (perpsAddress ?? '0x0000000000000000000000000000000000000000') as PerpsAddress;
    const account = useQuery({
        ...perpsAccountQueryOptions(client, queryAddress, dex),
        enabled: Boolean(perpsAddress && dex !== undefined),
    });

    const openOrders = useQuery({
        ...perpsOpenOrdersQueryOptions(client, queryAddress, dex),
        enabled: Boolean(perpsAddress && dex !== undefined),
    });
    // The Simple ticket may only change leverage once it knows the user holds nothing in this market:
    // both the positions and the resting orders have loaded, and the last load did not fail.
    const isMarketKnown = account.status === 'success' && openOrders.status === 'success';
    const isTrading =
        account.data && openOrders.data
            ? account.data.assetPositions.length > 0 || openOrders.data.length > 0
            : undefined;

    // An intent for a limit order (a price picked from the order book, or a draft left on a limit
    // order) shows the Advanced ticket, whatever the stored mode, until the user picks a mode for it.
    const intentKey = `${openId ?? ''}|${requestId ?? ''}|${initialOrderType}|${initialLimitPrice ?? ''}`;
    const isLimitIntent = initialOrderType === 'limit' || Boolean(initialLimitPrice) || draft?.orderType === 'limit';
    const [modePickedForIntent, setModePickedForIntent] = useState<string | null>(null);
    const ticketMode = resolvePerpsTicketMode({
        stored: storedTicketMode,
        isTrading,
        accountFailed: isTrading === undefined && (account.isError || openOrders.isError),
        wantsLimitOrder: isLimitIntent && modePickedForIntent !== intentKey,
    });
    const isSimple = ticketMode === 'simple';
    const handleTicketModeChange = (mode: PerpsTicketMode) => {
        storePerpsTicketMode(mode);
        setStoredTicketMode(mode);
        setModePickedForIntent(intentKey);
    };
    // The Simple ticket places market orders only, with no reduce-only and no TP/SL; what the
    // Advanced ticket had selected is kept for when the user switches back.
    const orderType = isSimple ? 'market' : selectedOrderType;
    const reduceOnly = !isSimple && selectedReduceOnly;
    const hasTpSl = !isSimple && selectedHasTpSl;

    useEffect(() => {
        markPerpsOrderDraftReturned();
    }, []);

    // The host's perps terminal hides its own Long / Short while this form is on screen. Outside
    // an iframe there is no host to tell.
    useEffect(() => {
        const report = (open: boolean) =>
            iframeBridgeProvider
                .request(IframeBridgeMethod.FIREFLY_WALLET_PERPS_ORDER_FORM, { open })
                .catch(() => undefined);
        void report(true);
        return () => void report(false);
    }, []);

    useEffect(() => {
        setIsFavorite(favorite);
    }, [favorite]);

    useEffect(
        () =>
            subscribeToPerpsFavoriteChanges(({ favorite: nextFavorite, name }) => {
                if (name.toLowerCase() !== toRawPerpsCoin(coin).toLowerCase()) return;
                setIsFavorite(nextFavorite);
            }),
        [coin],
    );

    const markPrice = coinInfo?.assetCtx?.markPx ?? activeAssetData?.markPx;
    const midPrice = coinInfo?.assetCtx?.midPx ?? markPrice;
    const priceChange = coinInfo?.priceDiffRatio;
    const maxLeverage = coinInfo?.maxLeverage ?? 1;
    const telemetryMaxLeverage = coinInfo?.maxLeverage;
    const telemetryToken = formatPerpsTelemetryToken(rawCoin, telemetryMaxLeverage);
    const availableToTrade = activeAssetData?.availableToTrade;
    const available = getPerpsDirectionalAvailableMargin(availableToTrade, direction);
    const orderPrice = orderType === 'market' ? midPrice : limitPrice;
    const estimatedFillPrice =
        orderType === 'limit' ? resolveEstimatedFillPrice({ direction, limitPrice, markPrice }) : orderPrice;
    const position = account.data?.assetPositions.find(({ position }) => position.coin === rawCoin)?.position;
    const hasRestingOrder = Boolean(openOrders.data?.some((order) => order.coin === rawCoin));
    // Simple ticket: a market the user already holds, or has orders resting in, keeps its leverage and
    // margin mode (changing them would change that position or those orders); otherwise the ticket's
    // own choice (3x isolated by default) is applied on submit.
    const simpleLockedBy = position ? 'position' : hasRestingOrder ? 'orders' : null;
    const simpleLeverage = position
        ? position.leverage.value
        : hasRestingOrder
          ? leverage
          : Math.min(simpleLeverageChoice ?? getPerpsSimpleDefaultLeverage(maxLeverage), maxLeverage);
    const simpleMarginMode: MarginMode = position ? position.leverage.type : hasRestingOrder ? marginMode : 'isolated';
    const effectiveLeverage = isSimple ? simpleLeverage : leverage;
    const effectiveMarginMode = isSimple ? simpleMarginMode : marginMode;
    const openFeeRate = getPerpsOpenFeeRate({ isHip3: Boolean(dex), builderFee: feeConfig?.builder?.fee });
    const simpleOrder = computePerpsSimpleOrder({
        amount: simpleAmountInput,
        leverage: simpleLeverage,
        price: orderPrice,
        szDecimals: coinInfo?.szDecimals,
        feeRate: openFeeRate,
        minimumOrderValue: MIN_HYPERLIQUID_ORDER_VALUE_USDC,
    });
    const advancedSize = useMemo(() => {
        if (!coinInfo) return '0';
        const input = new BigNumber(sizeInput || '0');
        const price = new BigNumber(orderPrice || '0');
        if (!input.isFinite() || input.lte(0) || !price.isFinite() || price.lte(0)) return '0';
        const amount = sizeUnit === 'USDC' ? input.dividedBy(price) : input;
        return canonicalizePerpsSize(amount, coinInfo.szDecimals);
    }, [coinInfo, orderPrice, sizeInput, sizeUnit]);
    const size = isSimple ? simpleOrder.size : advancedSize;
    const positionSize = position?.szi;
    const positionInMode = position?.leverage.type === effectiveMarginMode ? position : undefined;
    const isReduceOnlyTooLarge =
        reduceOnly &&
        account.data !== undefined &&
        isPerpsReduceOnlyOrderTooLarge({ isBuy: direction === 'buy', orderSize: size, positionSize });
    const tpSlContext = {
        isLong: direction === 'buy',
        entryPrice: orderPrice || '',
        leverage,
        size,
        szDecimals: coinInfo?.szDecimals,
    };
    const tpField = useTpSlField({
        ...tpSlContext,
        isTp: true,
        initialMethod: draft?.tpSlMethod,
        initialPrice: draft?.takeProfitPrice,
    });
    const slField = useTpSlField({
        ...tpSlContext,
        isTp: false,
        initialMethod: draft?.tpSlMethod,
        initialPrice: draft?.stopLossPrice,
    });
    const toggleTpSlMethod = () => {
        tpField.toggleMethod();
        slField.toggleMethod();
    };
    const notional = useMemo(() => new BigNumber(size || '0').multipliedBy(orderPrice || '0'), [orderPrice, size]);
    const marginRequired = notional.dividedBy(effectiveLeverage || 1);
    const canCalculateOrderSummary =
        new BigNumber(size || '0').gt(0) &&
        new BigNumber(orderPrice || '0').gt(0) &&
        Number.isFinite(effectiveLeverage) &&
        effectiveLeverage > 0;
    const estimatedLiquidationValue = useMemo(() => {
        if (!canCalculateOrderSummary || maxLeverage <= 0) return null;
        return calculateOrderLiquidationPrice({
            isLong: direction === 'buy',
            isIsolated: effectiveMarginMode === 'isolated',
            entryPrice: estimatedFillPrice!,
            size,
            leverage: effectiveLeverage,
            maxLeverage,
            crossAccountValue: crossMargin?.accountValue,
            crossMaintenanceMargin: crossMargin?.maintenanceMargin,
            position: positionInMode,
            marginTiers: coinInfo?.marginTable?.marginTiers,
        });
    }, [
        canCalculateOrderSummary,
        crossMargin?.accountValue,
        crossMargin?.maintenanceMargin,
        positionInMode,
        direction,
        estimatedFillPrice,
        effectiveLeverage,
        effectiveMarginMode,
        maxLeverage,
        coinInfo,
        size,
    ]);
    const estimatedLiquidationPrice =
        estimatedLiquidationValue && coinInfo ? formatPerpsPrice(estimatedLiquidationValue, coinInfo.szDecimals) : null;
    // Hyperliquid applies the asset's leverage setting to an order, so the Simple ticket sets it first
    // when it differs, through the same updateLeverage action as the Advanced leverage sheet.
    // Never while the market is unknown: a position or resting order not loaded yet would be changed too.
    const simpleLeverageUpdate =
        isSimple &&
        isMarketKnown &&
        !simpleLockedBy &&
        coinInfo &&
        (activeAssetData?.leverage.type !== 'isolated' || activeAssetData.leverage.value !== simpleLeverage)
            ? { asset: coinInfo.index, isCross: false, leverage: simpleLeverage }
            : null;
    const hasAvailableBalance = available !== undefined && new BigNumber(available).gt(0);
    // The Simple ticket also needs the fee to open, the same reserve its Max keeps back.
    const fundsRequired = isSimple ? simpleOrder.margin.plus(simpleOrder.fee) : marginRequired;
    const hasInsufficientMargin = available !== undefined && fundsRequired.gt(available);
    useEffect(() => {
        if (!coinInfo) return;
        if (!activeAssetData) {
            setLeverage(getDefaultLeverage(coinInfo.maxLeverage));
            return;
        }
        setMarginMode(activeAssetData.leverage.type);
        setLeverage(Math.min(activeAssetData.leverage.value, coinInfo.maxLeverage));
    }, [activeAssetData, coinInfo]);

    useEffect(() => {
        if (draft?.depositedAt === undefined) return;
        const timer = setTimeout(
            () => setDepositWaitOver(true),
            Math.max(0, getPerpsDepositWaitDeadline(draft.depositedAt) - Date.now()),
        );
        return () => clearTimeout(timer);
    }, [draft?.depositedAt]);

    useEffect(() => {
        if (telemetryMaxLeverage === undefined || !perpsAddress) return;
        capturePerpsWalletEvent(
            direction === 'buy'
                ? WalletTelemetryEventId.PERPS_MARKET_BUY_OPEN_SUCCESS
                : WalletTelemetryEventId.PERPS_MARKET_SELL_OPEN_SUCCESS,
            {
                firefly_wallet_address: perpsAddress,
                token: telemetryToken,
            },
        );
    }, [direction, openId, perpsAddress, telemetryMaxLeverage, telemetryToken]);

    const amountInputReportedRef = useRef(false);
    useEffect(() => {
        amountInputReportedRef.current = false;
    }, [openId]);
    const amountTelemetryInput = isSimple ? simpleAmountInput : sizeInput;
    useEffect(() => {
        if (
            amountInputReportedRef.current ||
            !amountTelemetryInput ||
            (!isSimple && amountTelemetryInput === draft?.sizeInput)
        ) {
            return;
        }
        if (!new BigNumber(amountTelemetryInput).gt(0)) return;
        amountInputReportedRef.current = true;
        capturePerpsWalletEvent(WalletTelemetryEventId.PERPS_ORDER_AMOUNT_INPUT, {
            firefly_wallet_address: perpsAddress,
            token: telemetryToken,
            type: direction,
        });
    }, [amountTelemetryInput, direction, draft?.sizeInput, isSimple, perpsAddress, telemetryToken]);

    useEffect(() => {
        if (orderType !== 'limit' || !midPrice || !coinInfo) return;
        if (!limitPrice || !validatePerpsPriceInput(limitPrice, coinInfo.szDecimals)) {
            setLimitPrice(canonicalizePerpsPrice(midPrice, coinInfo.szDecimals));
        }
    }, [coinInfo, limitPrice, midPrice, orderType, setLimitPrice]);

    const settingMutation = useMutation({
        mutationFn: ({ mode, nextLeverage }: { mode: MarginMode; nextLeverage: number }) =>
            withSkipPinCodeCheck(async () => {
                if (!walletClient || !address || !coinInfo) throw new Error('Wallet is unavailable.');
                const exchange = client.createExchangeClient(walletClient as PerpsWalletClient);
                await exchange.updateLeverage({
                    asset: coinInfo.index,
                    isCross: mode === 'cross',
                    leverage: nextLeverage,
                });
                return { mode, nextLeverage };
            }),
        onSuccess({ mode, nextLeverage }) {
            setMarginMode(mode);
            setLeverage(nextLeverage);
            setSheet(null);
            enqueueSuccessMessage(<Trans>Position settings updated.</Trans>);
        },
        onError(error) {
            const rawMessage = error instanceof Error ? error.message : undefined;
            if (isPerpsAccountMissingError(rawMessage)) {
                // Hyperliquid only knows an address after its first deposit; the account defaults apply until then.
                setSheet(null);
                enqueueErrorMessage(<Trans>Deposit first to change leverage or margin mode.</Trans>);
                return;
            }
            enqueueErrorMessage(
                isOpenPositionMarginError(rawMessage) ? (
                    <Trans>Margin mode cannot be changed while a position is open.</Trans>
                ) : (
                    <Trans>Failed to update position settings.</Trans>
                ),
                rawMessage ? { description: rawMessage } : undefined,
            );
        },
    });

    const favoriteMutation = useMutation({
        mutationFn: async (nextFavorite: boolean) => {
            const name = toRawPerpsCoin(coin);
            const endpoint = getFireflyEndpoint();
            if (nextFavorite) await endpoint.createPerpsFavorite(name);
            else await endpoint.removePerpsFavorite(name);
            return { favorite: nextFavorite, name };
        },
        onMutate(nextFavorite) {
            const previousFavorite = isFavorite;
            setIsFavorite(nextFavorite);
            return { previousFavorite };
        },
        onSuccess({ favorite: nextFavorite, name }) {
            void publishPerpsFavoriteChanged(name, nextFavorite).catch(() => {});
        },
        onError(_error, _nextFavorite, context) {
            setIsFavorite(context?.previousFavorite ?? favorite);
            enqueueErrorMessage(
                isFavorite ? <Trans>Failed to remove favorite.</Trans> : <Trans>Failed to add favorite.</Trans>,
            );
        },
    });

    const orderMutation = useMutation({
        async onMutate() {
            if (!address || !isRunningInIframe()) return;
            const operationId = crypto.randomUUID();
            await publishPerpsMutationStarted({
                requestId: operationId,
                address,
                operation: 'place-order',
                coins: [rawCoin],
            });
            return { requestId: operationId, address, coin: rawCoin };
        },
        mutationFn: () =>
            withSkipPinCodeCheck(async () => {
                if (!walletClient || !perpsAddress) throw new Error('Wallet is unavailable.');
                if (isBlocked) throw new Error('Perpetuals are unavailable in this region.');
                if (
                    !coinInfo ||
                    dex === undefined ||
                    !orderPrice ||
                    !new BigNumber(orderPrice).isFinite() ||
                    new BigNumber(orderPrice).lte(0)
                ) {
                    throw new Error('Market price is unavailable.');
                }
                if (orderType === 'limit' && !validatePerpsPriceInput(orderPrice, coinInfo.szDecimals)) {
                    throw new Error('Enter a valid limit price.');
                }
                if (new BigNumber(size).lte(0)) throw new Error('Enter an order size.');
                if (!reduceOnly && hasInsufficientMargin) throw new Error('Insufficient margin.');

                const isLong = direction === 'buy';
                if (reduceOnly) {
                    const latestAccount = await client.info.clearinghouseState({ user: perpsAddress, dex });
                    const latestPositionSize = latestAccount.assetPositions.find(
                        ({ position }) => position.coin === rawCoin,
                    )?.position.szi;
                    if (
                        isPerpsReduceOnlyOrderTooLarge({
                            isBuy: isLong,
                            orderSize: size,
                            positionSize: latestPositionSize,
                        })
                    ) {
                        throw new Error('Reduce Only order is too large.');
                    }
                }
                const submitOrderPrice =
                    orderType === 'limit' ? canonicalizePerpsPrice(orderPrice, coinInfo.szDecimals) : orderPrice;
                if (
                    hasTpSl &&
                    ((tpField.anchor === 'price' &&
                        tpField.price &&
                        !validatePerpsPriceInput(tpField.price, coinInfo.szDecimals)) ||
                        (slField.anchor === 'price' &&
                            slField.price &&
                            !validatePerpsPriceInput(slField.price, coinInfo.szDecimals)))
                ) {
                    throw new Error('Enter a valid take-profit or stop-loss price.');
                }
                const tpResolution = resolveValidatedTpSlSubmitPrice({
                    anchor: tpField.anchor,
                    gain: hasTpSl ? tpField.gain : '',
                    method: tpField.method,
                    priceInput: hasTpSl ? tpField.price : '',
                    entryPrice: submitOrderPrice,
                    markPrice,
                    isLong,
                    isTp: true,
                    leverage,
                    size,
                    szDecimals: coinInfo.szDecimals,
                });
                const slResolution = resolveValidatedTpSlSubmitPrice({
                    anchor: slField.anchor,
                    gain: hasTpSl ? slField.gain : '',
                    method: slField.method,
                    priceInput: hasTpSl ? slField.price : '',
                    entryPrice: submitOrderPrice,
                    markPrice,
                    isLong,
                    isTp: false,
                    leverage,
                    size,
                    szDecimals: coinInfo.szDecimals,
                });
                if (tpResolution.status === 'invalid' || slResolution.status === 'invalid') {
                    throw new Error('Invalid take-profit or stop-loss price.');
                }

                // A first order approves the service fee on its way: the order carries the fee, so
                // Hyperliquid would reject it without the approval. Done last, after every check
                // that can still stop the order.
                if (pendingBuilderFee) {
                    await pendingBuilderFee.approve().catch(() => {
                        throw new Error('Service fee approval failed.');
                    });
                }

                const exchange = client.createExchangeClient(walletClient as PerpsWalletClient);
                if (simpleLeverageUpdate) {
                    await exchange.updateLeverage(simpleLeverageUpdate).catch((error: unknown) => {
                        const rawMessage = error instanceof Error ? error.message : '';
                        throw new Error(rawMessage || 'Failed to set leverage.');
                    });
                }
                const response = await exchange
                    .order(
                        withPerpsBuilderFee(
                            buildPerpsOrderRequest({
                                asset: coinInfo.index,
                                isLong,
                                price: submitOrderPrice,
                                size,
                                szDecimals: coinInfo.szDecimals,
                                orderType,
                                safeType: hasTpSl ? 'tpSl' : reduceOnly ? 'reduceOnly' : 'none',
                                tpPrice: tpResolution.status === 'valid' ? tpResolution.price : null,
                                slPrice: slResolution.status === 'valid' ? slResolution.price : null,
                                slippage: DEFAULT_SLIPPAGE,
                            }),
                            feeConfig?.builder,
                        ),
                    )
                    .catch((error: unknown) => {
                        // The leverage change stands even though the order did not go through.
                        throw simpleLeverageUpdate
                            ? new PerpsLeverageChangedError(simpleLeverageUpdate.leverage, error)
                            : error;
                    });
                return {
                    response,
                    orderNotifications: getPerpsOrderNotificationResults(response, true, [
                        {
                            coin: rawCoin,
                            side: direction === 'buy' ? 'B' : 'A',
                            total: size,
                        },
                    ]),
                };
            }),
        async onSuccess({ response, orderNotifications }, _variables, context) {
            const orderOutcome = resolvePerpsOrderOutcome(response);
            capturePerpsWalletEvent(WalletTelemetryEventId.PERPS_ORDER_SUCCESS, {
                firefly_wallet_address: perpsAddress,
                token: telemetryToken,
                type: direction,
                order_type: orderType,
                order_outcome: orderOutcome ?? 'unknown',
            });
            clearPerpsOrderDraft();
            setSizeInput('');
            setSizePercentage(0);
            setSimpleAmountInput('');
            await publishPerpsMutation('place-order', 'success', {
                coin: context?.coin ?? rawCoin,
                address: context?.address ?? address ?? undefined,
                requestId: context?.requestId,
                orderOutcome,
                // Attached TP/SL orders have their own later execution notifications.
                orderNotifications,
                // The host offers to share a trade that opened or grew a position, not one that cut it.
                opensPosition:
                    !reduceOnly && (!position || new BigNumber(position.szi).gt(0) === (direction === 'buy')),
            });
            const didCloseWallet = await closeFireflyWallet();
            if (!didCloseWallet) enqueueSuccessMessage(<Trans>Order submitted.</Trans>);
            handleClose();
        },
        onError(error, _variables, context) {
            const rawMessage = error instanceof Error ? error.message : '';
            const message = resolvePerpsOrderErrorMessage(rawMessage);
            void publishPerpsMutation('place-order', 'failed', {
                coin: context?.coin ?? rawCoin,
                address: context?.address ?? address ?? undefined,
                requestId: context?.requestId,
                message: message || 'Order failed.',
            });
            if (error instanceof PerpsLeverageChangedError) {
                const changedLeverage = error.leverage;
                enqueueErrorMessage(
                    message
                        ? t`Leverage for ${coinDisplayName} is now ${changedLeverage}x isolated, but the order failed: ${message}`
                        : t`Leverage for ${coinDisplayName} is now ${changedLeverage}x isolated, but the order failed.`,
                );
                return;
            }
            enqueueErrorMessage(message ? t`Order failed: ${message}` : t`Order failed.`);
        },
    });

    const handlePercentage = (percentage: number) => {
        if (!coinInfo || !hasAvailableBalance) return;
        setSizePercentage(percentage);
        const enlargedBalance = new BigNumber(available || '0')
            .multipliedBy(leverage)
            .multipliedBy(percentage)
            .dividedBy(100);
        if (sizeUnit === 'USDC') setSizeInput(enlargedBalance.toFixed(2, BigNumber.ROUND_DOWN));
        else setSizeInput(canonicalizePerpsSize(enlargedBalance.dividedBy(orderPrice || '1'), coinInfo.szDecimals));
    };

    const handleSizeInput = (value: string) => {
        const normalized =
            sizeUnit === 'USDC'
                ? normalizeDecimalInput(value, { maxDecimals: 2 })
                : coinInfo
                  ? normalizePerpsSizeInput(value, coinInfo.szDecimals)
                  : null;
        if (normalized === null) return;
        setSizeInput(normalized);
        const input = new BigNumber(normalized || '0');
        const enlargedBalance = new BigNumber(available || '0').multipliedBy(leverage);
        const inputNotional = sizeUnit === 'USDC' ? input : input.multipliedBy(orderPrice || '0');
        const percentage = inputNotional.dividedBy(enlargedBalance).multipliedBy(100);
        setSizePercentage(percentage.isFinite() ? Math.min(100, Math.max(0, percentage.toNumber())) : 0);
    };

    const selectSizeUnit = (unit: 'USDC' | 'coin') => {
        if (!coinInfo) return;
        if (unit === sizeUnit) {
            setShowUnitMenu(false);
            return;
        }
        const currentSize = new BigNumber(size || '0');
        setSizeUnit(unit);
        setSizeInput(
            currentSize.gt(0)
                ? unit === 'coin'
                    ? canonicalizePerpsSize(currentSize, coinInfo.szDecimals)
                    : currentSize.multipliedBy(orderPrice || '0').toFixed(2, BigNumber.ROUND_DOWN)
                : '',
        );
        setShowUnitMenu(false);
    };

    const handleOrderTypeChange = () => {
        const targetOrderType = orderType === 'market' ? 'limit' : 'market';
        capturePerpsWalletEvent(WalletTelemetryEventId.PERPS_ORDER_TYPE_CHANGE_CLICK, {
            firefly_wallet_address: perpsAddress,
            token: telemetryToken,
            type: direction,
            order_type: orderType,
            target_order_type: targetOrderType,
        });
        setOrderType(targetOrderType);
    };

    // The host's perps page moved to another market while this form was open: follow it, so the
    // form never shows one market next to another market's chart. The side and order type carry
    // over; the size and limit price belong to the old market and start fresh. An order that is
    // already on its way is left alone.
    const isSubmittingOrder = orderMutation.isPending;
    useEffect(
        () =>
            subscribeToPerpsPageMarket(({ coin: pageCoin, favorite: pageFavorite }) => {
                if (toRawPerpsCoin(pageCoin) === toRawPerpsCoin(coin)) {
                    if (pageFavorite !== undefined) setIsFavorite(pageFavorite);
                    return;
                }
                if (isSubmittingOrder) return;
                void navigate({
                    to: '/perps',
                    search: {
                        kind: 'place-order',
                        coin: pageCoin,
                        direction,
                        orderType: selectedOrderType,
                        requestId: crypto.randomUUID(),
                        ...(openId ? { openId } : {}),
                        ...(pageFavorite === undefined ? {} : { favorite: String(pageFavorite) }),
                    },
                    replace: true,
                });
            }),
        [coin, direction, isSubmittingOrder, navigate, openId, selectedOrderType],
    );

    // A second click while the first one is still on its way (telemetry is awaited before the
    // mutation starts, so isPending is not set yet) must not place a second order.
    const submitInFlightRef = useRef(false);
    const handleOrderSubmit = async () => {
        if (submitInFlightRef.current) return;
        submitInFlightRef.current = true;

        try {
            await capturePerpsWalletEventAndWait(
                direction === 'buy'
                    ? WalletTelemetryEventId.PERPS_MARKET_BUY_CLICK
                    : WalletTelemetryEventId.PERPS_MARKET_SELL_CLICK,
                {
                    firefly_wallet_address: perpsAddress,
                    token: telemetryToken,
                    order_type: orderType,
                    price: orderType === 'limit' ? orderPrice : undefined,
                    leverage: `${effectiveLeverage}x`,
                    margin_mode: effectiveMarginMode,
                    order_size: isSimple
                        ? `${simpleOrder.notional.toFixed(2)} USDC`
                        : `${sizeInput || '0'} ${sizeUnit === 'USDC' ? 'USDC' : coinDisplayName}`,
                    reduce_only: reduceOnly ? 'Y' : 'N',
                    take_profit_price: hasTpSl ? tpField.priceDisplay || undefined : undefined,
                    stop_loss_price: hasTpSl ? slField.priceDisplay || undefined : undefined,
                },
            );
        } finally {
            orderMutation.mutate(undefined, {
                onSettled: () => {
                    submitInFlightRef.current = false;
                },
            });
        }
    };

    // Short on funds: the button takes the user to deposit, unless a deposit from this form is still landing.
    const needsDeposit = !reduceOnly && available !== undefined && (!hasAvailableBalance || hasInsufficientMargin);
    const isDepositLanding =
        needsDeposit &&
        !depositWaitOver &&
        draft?.depositedAt !== undefined &&
        !new BigNumber(available).gt(draft.availableBeforeDeposit ?? '0');
    const marginShortfall = canCalculateOrderSummary ? getPerpsMarginShortfall(fundsRequired, available) : null;
    const showsDepositGate = needsDeposit && !isDepositLanding && !isBlocked;
    const formTelemetryRef = useRef({ firefly_wallet_address: perpsAddress, token: telemetryToken, type: direction });
    formTelemetryRef.current = { firefly_wallet_address: perpsAddress, token: telemetryToken, type: direction };
    // Once each time the gate appears, not on every token or direction change while it shows.
    useEffect(() => {
        if (showsDepositGate)
            capturePerpsWalletEvent(WalletTelemetryEventId.PERPS_DEPOSIT_GATE_VIEW, formTelemetryRef.current);
    }, [showsDepositGate]);

    const handleDepositGateClick = () => {
        capturePerpsWalletEvent(WalletTelemetryEventId.PERPS_DEPOSIT_GATE_CLICK, {
            firefly_wallet_address: perpsAddress,
            token: telemetryToken,
            type: direction,
            shortfall_usd: marginShortfall?.toFixed(2),
        });
        return handleOpenDeposit();
    };

    const minimumOrderValue = MIN_HYPERLIQUID_ORDER_VALUE_USDC;
    // A hint, not a gate: Hyperliquid decides, and its rejection is reported as before.
    const isBelowMinimumOrderValue = !reduceOnly && notional.gt(0) && notional.lt(minimumOrderValue);
    const firstOrderFeeRate = pendingBuilderFee?.feeRate;

    // Simple waits until it knows the user's position and orders in this market, since it may change
    // the market's leverage; if they failed to load it does not guess.
    const isSimpleMarketUnknown = isSimple && !isMarketKnown;
    const isSimpleMarketFailed = isSimpleMarketUnknown && (account.isError || openOrders.isError);
    const submitDisabled =
        ticketMode === null ||
        isSimpleMarketUnknown ||
        orderMutation.isPending ||
        isAccountChecking ||
        isGeoblockLoading ||
        isBlocked ||
        !coinInfo ||
        !orderPrice ||
        new BigNumber(size).lte(0) ||
        (reduceOnly && (account.data === undefined || isReduceOnlyTooLarge)) ||
        (!reduceOnly && (available === undefined || hasInsufficientMargin));

    return (
        <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-primaryBottom text-main">
            <header className="flex shrink-0 items-start gap-4 p-4">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                    <IconButton
                        icon={StarIcon}
                        label={t`Favorite market`}
                        aria-pressed={isFavorite}
                        size="lg"
                        disabled={favoriteMutation.isPending}
                        iconProps={{ variant: isFavorite ? 'filled' : 'outline' }}
                        className={cn({ 'text-warn': isFavorite })}
                        onClick={() => favoriteMutation.mutate(!isFavorite)}
                    />
                    <div className="flex h-10 flex-col justify-center">
                        <div className="flex h-5 items-center gap-0.5">
                            <h1 className="text-lg font-semibold leading-none">{toPerpsMarketDisplayName(rawCoin)}</h1>
                            <Badge>{maxLeverage}x</Badge>
                        </div>
                        <p className="text-small font-medium leading-[17px] text-second">
                            {coinInfo ? formatPerpsPrice(markPrice, coinInfo.szDecimals) : '--'}{' '}
                            <span
                                className={cn(new BigNumber(priceChange ?? '').gte(0) ? 'text-success' : 'text-danger')}
                            >
                                {priceChange === undefined ? '--' : formatPerpsPercent(priceChange, { signed: true })}
                            </span>
                        </p>
                    </div>
                </div>
                <IconButton icon={CloseIcon} label={t`Close order form`} size="lg" onClick={handleClose} />
            </header>

            <main className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto px-4 [&>*]:shrink-0">
                <FilterChips animated={false} className="mb-3" aria-label={t`Order form mode`}>
                    <FilterChip shape="pill" selected={isSimple} onClick={() => handleTicketModeChange('simple')}>
                        <Trans>Simple</Trans>
                    </FilterChip>
                    <FilterChip
                        shape="pill"
                        selected={ticketMode === 'advanced'}
                        onClick={() => handleTicketModeChange('advanced')}
                    >
                        <Trans>Advanced</Trans>
                    </FilterChip>
                </FilterChips>

                {ticketMode === 'advanced' ? (
                    <div className="mb-3 grid grid-cols-3 gap-1.5">
                        <ControlButton onClick={() => setSheet('margin')}>
                            {marginMode === 'cross' ? <Trans>Cross</Trans> : <Trans>Isolated</Trans>}
                        </ControlButton>
                        <ControlButton onClick={() => setSheet('leverage')}>{leverage}x</ControlButton>
                        <ControlButton icon="switch" onClick={handleOrderTypeChange}>
                            {orderType === 'market' ? <Trans>Market</Trans> : <Trans>Limit</Trans>}
                        </ControlButton>
                    </div>
                ) : null}

                <div
                    role="tablist"
                    aria-label="Order direction"
                    className="flex rounded-md border border-secondaryLine p-1"
                >
                    <DirectionTab selected={direction === 'buy'} direction="buy" onClick={() => setDirection('buy')}>
                        <Trans>Buy / Long</Trans>
                    </DirectionTab>
                    <DirectionTab selected={direction === 'sell'} direction="sell" onClick={() => setDirection('sell')}>
                        <Trans>Sell / Short</Trans>
                    </DirectionTab>
                </div>

                {isSimple ? (
                    <PerpsSimpleTicket
                        coinDisplayName={coinDisplayName}
                        direction={direction}
                        amount={simpleAmountInput}
                        onAmountChange={setSimpleAmountInput}
                        available={available}
                        onDeposit={() => void handleOpenDeposit()}
                        feeRate={openFeeRate}
                        leverage={simpleLeverage}
                        marginMode={simpleMarginMode}
                        maxLeverage={maxLeverage}
                        price={orderPrice}
                        szDecimals={coinInfo?.szDecimals}
                        lockedBy={simpleLockedBy}
                        positionIsLong={position ? new BigNumber(position.szi).gt(0) : undefined}
                        onLeverageChange={setSimpleLeverageChoice}
                        order={simpleOrder}
                        minimumOrderValue={minimumOrderValue}
                        disabled={!coinInfo}
                    />
                ) : null}
                {isSimpleMarketFailed ? (
                    <p role="alert" className="mt-2 text-xs text-danger">
                        <Trans>
                            Your {coinDisplayName} position could not be loaded, so Simple cannot set leverage safely.
                            Try again later or switch to Advanced.
                        </Trans>
                    </p>
                ) : null}
                {ticketMode === null ? (
                    <div className="flex justify-center py-10">
                        <LoadingIcon size="lg" />
                    </div>
                ) : null}

                {ticketMode === 'advanced' && orderType === 'limit' ? (
                    <label className="mt-3 flex h-10 items-center rounded-md border border-secondaryLine px-2 focus-within:border-highlight">
                        <span className="sr-only">
                            <Trans>Limit price</Trans>
                        </span>
                        <input
                            value={limitPrice}
                            disabled={!coinInfo}
                            onChange={(event) => {
                                if (!coinInfo) return;
                                const value = resolvePerpsPriceInput(event.target.value, coinInfo.szDecimals);
                                if (value !== null) setLimitPrice(value);
                            }}
                            onBlur={() => {
                                if (limitPrice && coinInfo) {
                                    setLimitPrice(canonicalizePerpsPrice(limitPrice, coinInfo.szDecimals));
                                }
                            }}
                            inputMode="decimal"
                            placeholder={t`Price`}
                            className="min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-sm text-main shadow-none outline-none ring-0 placeholder:text-third focus:border-0 focus:outline-none focus:ring-0"
                        />
                        <span className="shrink-0 text-xs font-medium">USDC</span>
                        <button
                            type="button"
                            className="ml-1 shrink-0 text-sm font-medium text-highlight"
                            onClick={() => {
                                if (midPrice && coinInfo) {
                                    setLimitPrice(canonicalizePerpsPrice(midPrice, coinInfo.szDecimals));
                                }
                            }}
                        >
                            <Trans>Mid</Trans>
                        </button>
                    </label>
                ) : null}

                {ticketMode === 'advanced' ? (
                    <>
                        <label className="relative mt-3 flex h-10 items-center rounded-md border border-secondaryLine px-2 focus-within:border-highlight">
                            <span className="sr-only">
                                <Trans>Size</Trans>
                            </span>
                            <input
                                value={sizeInput}
                                disabled={!coinInfo}
                                onChange={(event) => handleSizeInput(event.target.value)}
                                onBlur={() => {
                                    if (!sizeInput || !coinInfo) return;
                                    setSizeInput(
                                        sizeUnit === 'USDC'
                                            ? new BigNumber(sizeInput).toFixed(2, BigNumber.ROUND_DOWN)
                                            : canonicalizePerpsSize(sizeInput, coinInfo.szDecimals),
                                    );
                                }}
                                inputMode="decimal"
                                placeholder={t`Size`}
                                className="min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-sm text-main shadow-none outline-none ring-0 placeholder:text-third focus:border-0 focus:outline-none focus:ring-0"
                            />
                            <button
                                type="button"
                                className="flex items-center gap-1 text-xs font-medium"
                                onClick={() => setShowUnitMenu((value) => !value)}
                            >
                                {sizeUnit === 'USDC' ? 'USDC' : coinDisplayName}
                                <ChevronDownIcon className="size-3.5" />
                            </button>
                            {showUnitMenu ? (
                                <div className="absolute right-0 top-11 z-30 w-16 overflow-hidden rounded-md bg-primaryBottom py-1 shadow-[0_8px_64px_rgba(0,0,0,0.1)] dark:shadow-none">
                                    <button
                                        type="button"
                                        className="h-9 w-full text-sm font-semibold"
                                        onClick={() => selectSizeUnit('USDC')}
                                    >
                                        USDC
                                    </button>
                                    <button
                                        type="button"
                                        className="h-9 w-full text-sm font-semibold"
                                        onClick={() => selectSizeUnit('coin')}
                                    >
                                        {coinDisplayName}
                                    </button>
                                </div>
                            ) : null}
                        </label>

                        <SizeSlider value={sizePercentage} onChange={handlePercentage} />

                        <div className="mt-2 flex h-6 items-center justify-between text-sm">
                            <span className="text-second">
                                <Trans>Available to Trade</Trans>
                            </span>
                            <button
                                type="button"
                                className="flex items-center gap-1 font-medium"
                                onClick={() => void handleOpenDeposit()}
                            >
                                {available === undefined ? '--' : formatPerpsUsdValue(available)}{' '}
                                <AddCircleIcon className="size-3 text-highlight" />
                            </button>
                        </div>

                        {isBelowMinimumOrderValue ? (
                            <p className="mt-1 text-xs text-warn">
                                <Trans>Minimum order value is {minimumOrderValue} USDC.</Trans>
                            </p>
                        ) : null}

                        <div className="mt-4 space-y-1">
                            {/* Reduce Only means nothing without a position in this market to reduce. */}
                            {position || reduceOnly ? (
                                <CheckboxRow
                                    checked={reduceOnly}
                                    onChange={(checked) => {
                                        setReduceOnly(checked);
                                        if (checked) setHasTpSl(false);
                                    }}
                                >
                                    <Trans>Reduce Only</Trans>
                                </CheckboxRow>
                            ) : null}
                            <CheckboxRow
                                checked={hasTpSl}
                                onChange={(checked) => {
                                    setHasTpSl(checked);
                                    if (checked) setReduceOnly(false);
                                }}
                            >
                                <Trans>Take Profit / Stop Loss</Trans>
                            </CheckboxRow>
                        </div>

                        {hasTpSl && coinInfo ? (
                            <div className="mt-3 space-y-1.5">
                                <div className="grid grid-cols-2 gap-2">
                                    <CompactPriceField
                                        placeholder={t`TP Price`}
                                        value={tpField.priceDisplay}
                                        szDecimals={coinInfo.szDecimals}
                                        onChange={tpField.changePrice}
                                    />
                                    <GainField
                                        placeholder={t`Gain`}
                                        value={tpField.gainDisplay}
                                        method={tpField.method}
                                        onChange={tpField.changeGain}
                                        onToggleMethod={toggleTpSlMethod}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <CompactPriceField
                                        placeholder={t`SL Price`}
                                        value={slField.priceDisplay}
                                        szDecimals={coinInfo.szDecimals}
                                        onChange={slField.changePrice}
                                    />
                                    <GainField
                                        placeholder={t`Loss`}
                                        value={slField.gainDisplay}
                                        method={slField.method}
                                        onChange={slField.changeGain}
                                        onToggleMethod={toggleTpSlMethod}
                                    />
                                </div>
                            </div>
                        ) : null}
                    </>
                ) : null}

                <div className="mt-auto space-y-2 pb-4 pt-8 text-sm">
                    {isSimple ? (
                        <PerpsSimpleSummary
                            coinDisplayName={coinDisplayName}
                            isLong={direction === 'buy'}
                            order={simpleOrder}
                            marginMode={simpleMarginMode}
                            referencePrice={estimatedFillPrice}
                            liquidationPrice={estimatedLiquidationValue}
                            szDecimals={coinInfo?.szDecimals}
                        />
                    ) : ticketMode === 'advanced' ? (
                        <>
                            <SummaryRow
                                label={<Trans>Est. Liquidation</Trans>}
                                value={estimatedLiquidationPrice ? `$${estimatedLiquidationPrice}` : 'N/A'}
                            />
                            <SummaryRow
                                label={<Trans>Order Value</Trans>}
                                value={canCalculateOrderSummary ? formatPerpsUsdValue(notional) : '-'}
                            />
                            <SummaryRow
                                label={<Trans>Margin Required</Trans>}
                                value={canCalculateOrderSummary ? formatPerpsUsdValue(marginRequired) : '-'}
                            />
                        </>
                    ) : null}
                    {needsDeposit && !isDepositLanding && marginShortfall && !isBlocked ? (
                        <p className="text-xs text-second">
                            <Trans>You need {formatPerpsUsdValue(marginShortfall)} more to place this order.</Trans>
                        </p>
                    ) : null}
                    {isBlocked ? (
                        <p role="alert" className="rounded-md bg-dangerBg p-2 text-xs text-danger">
                            <Trans>This feature is currently unavailable in your region.</Trans>
                        </p>
                    ) : null}
                </div>
            </main>

            <footer className="shrink-0 bg-primaryBottom px-4 pb-4 pt-2">
                {pendingBuilderFee && !needsDeposit ? (
                    <p className="mb-2 text-center text-xs leading-4 text-second">
                        <Trans>A {firstOrderFeeRate} service fee charged by Firefly</Trans>
                    </p>
                ) : null}
                <button
                    type="button"
                    disabled={
                        needsDeposit
                            ? ticketMode === null ||
                              isDepositLanding ||
                              orderMutation.isPending ||
                              isAccountChecking ||
                              isGeoblockLoading ||
                              isBlocked
                            : submitDisabled
                    }
                    className={cn(
                        'h-12 w-full rounded-full text-base font-bold text-white disabled:opacity-40',
                        direction === 'buy' ? 'bg-success' : 'bg-danger',
                    )}
                    onClick={() => void (needsDeposit ? handleDepositGateClick() : handleOrderSubmit())}
                >
                    {orderMutation.isPending ? (
                        <Trans>Submitting…</Trans>
                    ) : isAccountChecking ? (
                        <Trans>Checking account mode…</Trans>
                    ) : isDepositLanding ? (
                        <Trans>Waiting for funds…</Trans>
                    ) : needsDeposit ? (
                        <Trans>Deposit to trade</Trans>
                    ) : isReduceOnlyTooLarge ? (
                        <Trans>Reduce Only order is too large.</Trans>
                    ) : (
                        <Trans>Place Order</Trans>
                    )}
                </button>
                <PerpsPoweredBy
                    address={perpsAddress}
                    feeRate={feeConfig?.builder ? formatPerpsBuilderMaxFeeRate(feeConfig.builder.fee) : undefined}
                />
            </footer>

            <OrderControlDrawer
                sheet={sheet}
                setSheet={setSheet}
                marginMode={marginMode}
                leverage={leverage}
                maxLeverage={maxLeverage}
                loading={settingMutation.isPending}
                marginTiers={coinInfo?.marginTable?.marginTiers}
                rawCoin={rawCoin}
                onConfirmMargin={(mode) => settingMutation.mutate({ mode, nextLeverage: leverage })}
                onConfirmLeverage={(nextLeverage) => settingMutation.mutate({ mode: marginMode, nextLeverage })}
            />
        </div>
    );
});

function ControlButton({
    children,
    icon = 'chevron',
    onClick,
}: {
    children: React.ReactNode;
    icon?: 'chevron' | 'switch';
    onClick(): void;
}) {
    return (
        <button
            type="button"
            className="flex h-10 items-center justify-between rounded-md border border-secondaryLine px-2.5 text-xs font-medium"
            onClick={onClick}
        >
            {children}
            {icon === 'switch' ? (
                <TransferIcon className="size-3.5 text-second" />
            ) : (
                <ChevronDownIcon className="size-3.5" />
            )}
        </button>
    );
}

function DirectionTab({
    children,
    selected,
    direction,
    onClick,
}: {
    children: React.ReactNode;
    selected: boolean;
    direction: 'buy' | 'sell';
    onClick(): void;
}) {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={selected}
            className={cn(
                'flex-1 rounded px-3 py-1.5 text-sm font-semibold',
                selected
                    ? direction === 'buy'
                        ? 'bg-successSolid text-white'
                        : 'bg-dangerSolid text-white'
                    : 'text-second',
            )}
            onClick={onClick}
        >
            {children}
        </button>
    );
}

function SizeSlider({ value, onChange }: { value: number; onChange(value: number): void }) {
    const steps = [0, 25, 50, 75, 100];
    return (
        <div className="relative mt-3 h-6" aria-label="Order size percentage">
            <div className="pointer-events-none absolute inset-x-[7px] top-1/2 h-0.5 -translate-y-1/2 bg-third" />
            <div
                className="pointer-events-none absolute left-[7px] top-1/2 h-0.5 -translate-y-1/2 bg-main"
                style={{ width: `calc(${value}% - ${value * 0.14}px)` }}
            />
            {steps.map((step) => (
                <span
                    key={step}
                    className={cn(
                        'pointer-events-none absolute top-1/2 z-10 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-primaryBottom',
                        step < value ? 'border-main' : 'border-third',
                    )}
                    style={{ left: `calc(7px + (100% - 14px) * ${step / 100})` }}
                />
            ))}
            <span
                className="pointer-events-none absolute top-1/2 z-10 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-main bg-primaryBottom"
                style={{ left: `calc(7px + (100% - 14px) * ${value / 100})` }}
            />
            <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={value}
                aria-label="Order size percentage"
                className="absolute inset-0 z-20 size-full cursor-pointer opacity-0"
                onChange={(event) => onChange(Number(event.target.value))}
            />
        </div>
    );
}

function CheckboxRow({
    checked,
    children,
    onChange,
}: {
    checked: boolean;
    children: React.ReactNode;
    onChange(checked: boolean): void;
}) {
    return (
        <label className="flex h-6 items-center gap-1.5 text-sm font-medium">
            <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                className={cn(
                    'flex size-4 items-center justify-center rounded-[3px] border',
                    checked ? 'border-main bg-main text-primaryBottom' : 'border-third',
                )}
                onClick={() => onChange(!checked)}
            >
                {checked ? <CheckIcon className="size-3" /> : null}
            </button>
            {children}
        </label>
    );
}

function CompactPriceField({
    placeholder,
    value,
    szDecimals,
    onChange,
}: {
    placeholder: string;
    value: string;
    szDecimals: number;
    onChange(value: string): void;
}) {
    return (
        <label className="flex h-8 items-center rounded-md border border-secondaryLine px-2">
            <input
                value={value}
                onChange={(event) => {
                    const nextValue = resolvePerpsPriceInput(event.target.value, szDecimals);
                    if (nextValue !== null) onChange(nextValue);
                }}
                onBlur={() => {
                    if (value) onChange(canonicalizePerpsPrice(value, szDecimals));
                }}
                inputMode="decimal"
                placeholder={placeholder}
                className="min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-xs text-main shadow-none outline-none ring-0 placeholder:text-third focus:border-0 focus:outline-none focus:ring-0"
            />
            <span className="text-xs font-medium">$</span>
        </label>
    );
}

function GainField({
    placeholder,
    value,
    method,
    onChange,
    onToggleMethod,
}: {
    placeholder: string;
    value: string;
    method: ComputeMethod;
    onChange(value: string): void;
    onToggleMethod(): void;
}) {
    return (
        <label className="flex h-8 items-center rounded-md border border-secondaryLine px-2">
            <input
                value={value}
                onChange={(event) => onChange(event.target.value)}
                inputMode="decimal"
                placeholder={placeholder}
                className="min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-xs text-main shadow-none outline-none ring-0 placeholder:text-third focus:border-0 focus:outline-none focus:ring-0"
            />
            <button type="button" className="flex items-center gap-0.5 text-xs font-medium" onClick={onToggleMethod}>
                {method === 'usd' ? '$' : '%'} <TransferIcon className="size-3 text-second" />
            </button>
        </label>
    );
}

function SummaryRow({ label, value }: { label: React.ReactNode; value: string }) {
    return (
        <div className="flex items-center justify-between">
            <span className="text-second">{label}</span>
            <strong>{value}</strong>
        </div>
    );
}

interface OrderControlDrawerProps {
    sheet: Sheet;
    setSheet(value: Sheet): void;
    marginMode: MarginMode;
    leverage: number;
    maxLeverage: number;
    loading: boolean;
    marginTiers?: PerpsMarginTier[];
    rawCoin: string;
    onConfirmMargin(value: MarginMode): void;
    onConfirmLeverage(value: number): void;
}

function OrderControlDrawer(props: OrderControlDrawerProps) {
    return (
        <Drawer
            open={props.sheet !== null}
            onOpenChange={(open) => {
                if (!open) props.setSheet(null);
            }}
        >
            <DrawerContent
                className="mx-auto w-full max-w-[800px] rounded-t-[36px] border border-line bg-bgModal text-main shadow-[0_16px_20px_rgba(0,0,0,0.1)] dark:shadow-none"
                bodyClassName="px-4 pb-4"
            >
                <SheetHandle />
                {props.sheet === 'margin' ? (
                    <MarginModeContent
                        current={props.marginMode}
                        loading={props.loading}
                        onConfirm={props.onConfirmMargin}
                    />
                ) : null}
                {props.sheet === 'leverage' ? (
                    <LeverageContent
                        current={props.leverage}
                        max={props.maxLeverage}
                        coin={toPerpsCoinDisplayName(props.rawCoin)}
                        loading={props.loading}
                        marginTiers={props.marginTiers}
                        onConfirm={props.onConfirmLeverage}
                    />
                ) : null}
            </DrawerContent>
        </Drawer>
    );
}

function SheetHandle() {
    return <div className="mx-auto mb-4 mt-2 h-1 w-10 rounded-full bg-third" />;
}

function MarginModeContent({
    current,
    loading,
    onConfirm,
}: {
    current: MarginMode;
    loading: boolean;
    onConfirm(value: MarginMode): void;
}) {
    const [selected, setSelected] = useState(current);
    useEffect(() => setSelected(current), [current]);
    return (
        <div className="flex flex-col gap-4">
            <h2 className="text-xl font-bold">
                <Trans>Margin Mode</Trans>
            </h2>
            <div className="space-y-3">
                <MarginOption
                    selected={selected === 'cross'}
                    title={<Trans>Cross</Trans>}
                    description={
                        <Trans>
                            All cross positions share the same cross margin as collateral. In the event of liquidation,
                            your cross margin balance and any remaining open positions under assets in this mode may be
                            forfeited.
                        </Trans>
                    }
                    onClick={() => setSelected('cross')}
                />
                <MarginOption
                    selected={selected === 'isolated'}
                    title={<Trans>Isolated</Trans>}
                    description={
                        <Trans>
                            Manage your risk on individual positions by restricting the amount of margin allocated to
                            each. If the margin ratio of an isolated position reaches 100%, the position will be
                            liquidated. Margin can be added or removed to individual positions in this mode.
                        </Trans>
                    }
                    onClick={() => setSelected('isolated')}
                />
            </div>
            <ConfirmButton loading={loading} onClick={() => onConfirm(selected)} />
        </div>
    );
}

function MarginOption({
    selected,
    title,
    description,
    onClick,
}: {
    selected: boolean;
    title: React.ReactNode;
    description: React.ReactNode;
    onClick(): void;
}) {
    return (
        <button type="button" className="w-full text-left" onClick={onClick}>
            <span className="flex items-center gap-1.5 text-base font-medium">
                <span
                    className={cn(
                        'flex size-5 items-center justify-center rounded border',
                        selected ? 'border-main bg-main text-primaryBottom' : 'border-main',
                    )}
                >
                    {selected ? <CheckIcon className="size-3.5" /> : null}
                </span>
                {title}
            </span>
            <span className="mt-2 block text-small font-medium leading-[17px] text-second">{description}</span>
        </button>
    );
}

function LeverageContent({
    current,
    max,
    coin,
    loading,
    marginTiers,
    onConfirm,
}: {
    current: number;
    max: number;
    coin: string;
    loading: boolean;
    marginTiers?: PerpsMarginTier[];
    onConfirm(value: number): void;
}) {
    const [value, setValue] = useState(current);
    useEffect(() => setValue(Math.min(current, max)), [current, max]);
    const clamp = (next: number) => Math.min(max, Math.max(1, next));
    const positionLimit = getPerpsLeveragePositionLimit(marginTiers, value);
    const maxPosition = positionLimit
        ? formatPerpsUsdValue(positionLimit, {
              decimalPlaces: 0,
              minimumDecimalPlaces: 0,
              symbol: false,
          })
        : undefined;
    return (
        <div className="flex min-h-[325px] flex-col gap-4">
            <h2 className="pt-3 text-xl font-bold leading-6">
                <Trans>Adjust Leverage</Trans>
            </h2>
            <div className="flex items-center justify-between">
                <LeverageStepButton onClick={() => setValue((currentValue) => clamp(currentValue - 1))}>
                    <SubtractIcon className="size-6" />
                </LeverageStepButton>
                <strong className="text-[32px] font-semibold leading-10">{value}x</strong>
                <LeverageStepButton onClick={() => setValue((currentValue) => clamp(currentValue + 1))}>
                    <AddIcon className="size-6" />
                </LeverageStepButton>
            </div>
            <LeverageSlider value={value} min={1} max={max} onChange={(next) => setValue(clamp(next))} />
            <ul className="list-disc pl-[19.5px] text-small font-medium leading-[17px] text-second">
                <li>
                    <Trans>
                        Control the leverage used for {coin} positions. The maximum leverage is {max}x.
                    </Trans>
                </li>
                {maxPosition ? (
                    <li>
                        <Trans>Maximum position at current leverage: {maxPosition} USDC.</Trans>
                    </li>
                ) : null}
                <li>
                    <Trans>Max position size decreases the higher your leverage.</Trans>
                </li>
            </ul>
            <div className="mt-auto">
                <ConfirmButton loading={loading} onClick={() => onConfirm(value)} />
            </div>
        </div>
    );
}

function LeverageStepButton({ children, onClick }: { children: React.ReactNode; onClick(): void }) {
    return (
        <button
            type="button"
            className="flex size-10 items-center justify-center rounded-lg bg-lightBg text-second"
            onClick={onClick}
        >
            {children}
        </button>
    );
}

function LeverageSlider({
    value,
    min,
    max,
    onChange,
}: {
    value: number;
    min: number;
    max: number;
    onChange(value: number): void;
}) {
    const ratio = max === min ? 0 : (value - min) / (max - min);
    return (
        <div className="relative h-[15px] py-[5px]">
            <div className="pointer-events-none absolute inset-x-0 top-[5px] h-1 rounded-full bg-[#5e69ff]/20" />
            <div
                className="pointer-events-none absolute left-0 top-[5px] h-1 rounded-full bg-[#5e69ff]"
                style={{ width: `${ratio * 100}%` }}
            />
            <span
                className="pointer-events-none absolute top-[7px] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-secondaryLine bg-primaryBottom shadow-[0_2px_4px_rgba(94,105,255,0.36)]"
                style={{ left: `${ratio * 100}%` }}
            />
            <input
                type="range"
                min={min}
                max={max}
                step={1}
                value={value}
                aria-label="Leverage"
                className="absolute inset-x-0 -top-1 z-10 h-6 w-full cursor-pointer opacity-0"
                onChange={(event) => onChange(Number(event.target.value))}
            />
        </div>
    );
}

function ConfirmButton({ loading, onClick }: { loading: boolean; onClick(): void }) {
    return (
        <ActionButton size="lg" disabled={loading} className="flex-none" onClick={onClick}>
            {loading ? <Trans>Confirming…</Trans> : <Trans>Confirm</Trans>}
        </ActionButton>
    );
}
