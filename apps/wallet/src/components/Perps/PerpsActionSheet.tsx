import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import type { PerpsIntent, PerpsOrderNotificationResult } from '@dimensiondev/iframe-bridge';
import { selectPerpsPositionTpslOrders } from '@dimensiondev/perps/selectPerpsPositionTpslOrders';
import {
    buildClosePositionOrder,
    canConfirmClose,
    closeAmountToRatio,
    closeRatioToAmount,
    type ComputeMethod,
    computeTpslExpectedPnlUsd,
    normalizePriceInput,
    type PerpsWalletClient,
    resolvePerpCoinIndex,
    validatePerpsPriceInput,
    withPerpsBuilderFee,
} from '@dimensiondev/perps-core';
import {
    canonicalizePerpsPrice,
    canonicalizePerpsSize,
    formatPerpsPrice,
    formatPerpsSize,
    normalizePerpsSizeInput,
    resolvePerpsMarketIconBackground,
    resolvePerpsMarketIconUrl,
} from '@dimensiondev/perps-core/utils';
import { usePerpsClient, usePerpsMarkets } from '@dimensiondev/perps-react';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';
import { normalizeDecimalInput } from '@dimensiondev/utils/normalizeDecimalInput';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import type { ClearinghouseStateResponse, FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';
import { useMutation, useQuery } from '@tanstack/react-query';
import BigNumber from 'bignumber.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useConnectors, useWalletClient } from 'wagmi';

import { type AdjustMarginMode, getAdjustMarginInputState } from '#/components/Perps/adjustMarginInput.js';
import { buildPerpsModifyOrder } from '#/components/Perps/buildPerpsModifyOrder.js';
import { buildPerpsPositionTpsl } from '#/components/Perps/buildPerpsPositionTpsl.js';
import { formatPerpsPnlUsdc, formatPerpsPriceUsd } from '#/components/Perps/formatPerpsPresentation.js';
import { getPerpsActionTargetStatus } from '#/components/Perps/getPerpsActionTargetStatus.js';
import { getPerpsCanceledOrderNotifications } from '#/components/Perps/getPerpsCanceledOrderNotifications.js';
import { getPerpsOrderNotificationResults } from '#/components/Perps/getPerpsOrderNotificationResults.js';
import { getTopLevelOpenOrders } from '#/components/Perps/getTopLevelOpenOrders.js';
import { PerpsAdjustMarginDrawer } from '#/components/Perps/PerpsAdjustMarginDrawer.js';
import { PerpsBatchError, toPerpsBatchError } from '#/components/Perps/PerpsBatchError.js';
import { toPerpsCoinDisplayName, toRawPerpsCoin } from '#/components/Perps/perpsCoin.js';
import { resolvePerpsOrderErrorMessage } from '#/components/Perps/resolvePerpsOrderErrorMessage.js';
import { resolvePositionTpslSubmission } from '#/components/Perps/resolvePositionTpslSubmission.js';
import { usePerpsMarketData } from '#/components/Perps/usePerpsMarketData.js';
import { useTpSlField } from '#/components/Perps/useTpSlField.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '#/components/ui/drawer.js';
import { closeFireflyWallet } from '#/helpers/closeFireflyWallet.js';
import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { publishPerpsMutation, publishPerpsMutationStarted } from '#/helpers/perpsMutation.js';
import { capturePerpsActionConfirmAndWait, isPerpsActionIntent } from '#/helpers/perpsTelemetry.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useCachedEvmAddress } from '#/hooks/useCachedWalletAddresses.js';
import { perpsFeeConfigQueryOptions } from '#/queries/perpsFeeConfigQueryOptions.js';

type ActionIntent = Exclude<PerpsIntent, { kind: 'account' | 'deposit' | 'withdraw' | 'place-order' }>;
type Position = ClearinghouseStateResponse['assetPositions'][number]['position'];

interface Props {
    intent: ActionIntent;
    positions: Position[];
    orders: FrontendOpenOrdersResponse;
    isAccountLoading: boolean;
    isOrdersLoading: boolean;
    withdrawable?: string;
    onClose(): void;
}

function titleForIntent(kind: ActionIntent['kind']) {
    switch (kind) {
        case 'add-margin':
            return <Trans>Add Margin</Trans>;
        case 'edit-tpsl':
            return <Trans>Take Profit / Stop Loss</Trans>;
        case 'market-close':
            return <Trans>Market Close</Trans>;
        case 'limit-close':
            return <Trans>Limit Close</Trans>;
        case 'modify-order':
            return <Trans>Modify Order</Trans>;
        case 'cancel-order':
            return <Trans>Cancel Order</Trans>;
        case 'cancel-all':
            return <Trans>Cancel All Orders</Trans>;
        case 'close-all':
            return <Trans>Close All Positions</Trans>;
    }
}

export function PerpsActionSheet({
    intent,
    positions,
    orders,
    isAccountLoading,
    isOrdersLoading,
    withdrawable,
    onClose,
}: Props) {
    const client = usePerpsClient();
    const { data: feeConfig } = useQuery(perpsFeeConfigQueryOptions());
    const markets = usePerpsMarkets();
    const connectors = useConnectors();
    const address = useCachedEvmAddress();
    const { data: walletClient } = useWalletClient({
        connector: connectors.find((connector) => connector.id === PRIVY_CONNECTOR_ID),
    });
    const targetCoin = 'coin' in intent && intent.coin ? toRawPerpsCoin(intent.coin) : (positions[0]?.coin ?? 'BTC');
    const targetCoinDisplayName = toPerpsCoinDisplayName(targetCoin);
    const { coinInfo } = usePerpsMarketData(targetCoin);
    const [amount, setAmount] = useState('');
    const [marginAdjustMode, setMarginAdjustMode] = useState<AdjustMarginMode>('add');
    const [amountRatio, setAmountRatio] = useState(0);
    const [price, setPrice] = useState('');
    const closeDefaultsKeyRef = useRef('');
    const targetPosition = useMemo(
        () => positions.find((position) => position.coin === targetCoin),
        [positions, targetCoin],
    );
    const targetOrder = useMemo(
        () =>
            'orderId' in intent
                ? orders.find((order) => String(order.oid) === intent.orderId && order.coin === targetCoin)
                : undefined,
        [intent, orders, targetCoin],
    );
    const positionTpsl = useMemo(() => {
        return selectPerpsPositionTpslOrders({ coin: targetCoin, orders });
    }, [orders, targetCoin]);
    const targetStatus = getPerpsActionTargetStatus({
        intent,
        hasPosition: Boolean(targetPosition),
        hasOrder: Boolean(targetOrder),
        isAccountLoading,
        isOrdersLoading,
        isMarketsLoading: markets.isLoading,
    });
    const isTargetLoading =
        targetStatus === 'loading' ||
        (targetStatus === 'ready' && ('positionId' in intent || 'orderId' in intent) && !coinInfo);
    const isTargetMissing = targetStatus === 'missing';
    const absolutePositionSize = targetPosition ? new BigNumber(targetPosition.szi).abs().toFixed() : '0';
    const markPrice =
        coinInfo?.assetCtx?.markPx ??
        (targetPosition && new BigNumber(targetPosition.szi).abs().gt(0)
            ? new BigNumber(targetPosition.positionValue).dividedBy(new BigNumber(targetPosition.szi).abs()).toFixed()
            : undefined);
    const midPrice = coinInfo?.assetCtx?.midPx ?? markPrice;

    useEffect(() => {
        if (!targetPosition || !coinInfo || (intent.kind !== 'market-close' && intent.kind !== 'limit-close')) return;
        if (intent.kind === 'limit-close' && !midPrice) return;
        const defaultsKey = `${intent.kind}:${targetPosition.coin}:${targetPosition.szi}`;
        if (closeDefaultsKeyRef.current === defaultsKey) return;
        closeDefaultsKeyRef.current = defaultsKey;
        setAmount(absolutePositionSize);
        setAmountRatio(100);
        setPrice(
            intent.kind === 'limit-close' && midPrice ? canonicalizePerpsPrice(midPrice, coinInfo.szDecimals) : '',
        );
    }, [absolutePositionSize, coinInfo, intent.kind, midPrice, targetPosition]);

    const tpslSide = new BigNumber(targetPosition?.szi ?? '0').gt(0) ? 'long' : 'short';
    const tpslReferencePrice = targetPosition?.entryPx ?? '';
    const tpslLeverage = targetPosition?.leverage.value ?? 1;
    const tpslSzDecimals = coinInfo?.szDecimals;
    const tpslContext = {
        isLong: tpslSide === 'long',
        entryPrice: tpslReferencePrice,
        leverage: tpslLeverage,
        size: absolutePositionSize,
        szDecimals: tpslSzDecimals,
        initialMethod: 'ratio' as const,
    };
    // A prefilled price (e.g. from dragging the chart line) opens the drawer in replace mode for that side.
    const prefilledTpPrice = intent.kind === 'edit-tpsl' ? intent.tpPrice : undefined;
    const prefilledSlPrice = intent.kind === 'edit-tpsl' ? intent.slPrice : undefined;
    const tpField = useTpSlField({ ...tpslContext, isTp: true, initialPrice: prefilledTpPrice });
    const slField = useTpSlField({ ...tpslContext, isTp: false, initialPrice: prefilledSlPrice });
    const replacingTp = prefilledTpPrice ? positionTpsl.tp : undefined;
    const replacingSl = prefilledSlPrice ? positionTpsl.sl : undefined;
    const tpslSubmission =
        tpslSzDecimals === undefined
            ? undefined
            : resolvePositionTpslSubmission({
                  tp: { existing: positionTpsl.tp, replace: Boolean(prefilledTpPrice), price: tpField.priceDisplay },
                  sl: { existing: positionTpsl.sl, replace: Boolean(prefilledSlPrice), price: slField.priceDisplay },
                  szDecimals: tpslSzDecimals,
              });
    const toggleTpSlMethod = () => {
        tpField.toggleMethod();
        slField.toggleMethod();
    };
    const changeTpslPrice = (field: typeof tpField, rawValue: string) => {
        if (tpslSzDecimals === undefined) return;
        const normalized = normalizePriceInput(rawValue);
        if (normalized && !validatePerpsPriceInput(normalized, tpslSzDecimals)) return;
        field.changePrice(normalized);
    };

    const mutation = useMutation({
        async onMutate() {
            if (!address || !isRunningInIframe() || intent.kind === 'add-margin') return;
            const coins =
                intent.kind === 'cancel-all' || intent.kind === 'close-all'
                    ? [...new Set((intent.kind === 'cancel-all' ? orders : positions).map(({ coin }) => coin))].filter(
                          (coin) => !intent.coin || coin === targetCoin,
                      )
                    : [targetCoin];
            if (!coins.length) return;
            const requestId = crypto.randomUUID();
            await publishPerpsMutationStarted({
                requestId,
                address,
                operation: intent.kind,
                coins,
                ...(intent.kind === 'cancel-order' && targetOrder ? { orderIds: [targetOrder.oid] } : {}),
            });
            return { requestId, address };
        },
        mutationFn: () =>
            withSkipPinCodeCheck(async (): Promise<PerpsOrderNotificationResult[] | undefined> => {
                if (!walletClient) throw new Error('Wallet is unavailable.');
                if (!markets.data) throw new Error('Market metadata is unavailable.');
                const exchange = client.createExchangeClient(walletClient as PerpsWalletClient);

                if (intent.kind === 'cancel-order') {
                    if (!targetOrder || !coinInfo) throw new Error('The order is no longer available.');
                    await exchange.cancel({ cancels: [{ a: coinInfo.index, o: targetOrder.oid }] });
                    return getPerpsCanceledOrderNotifications([targetOrder.oid], orders);
                }
                if (intent.kind === 'modify-order') {
                    if (!targetOrder || !coinInfo) throw new Error('The order is no longer available.');
                    const response = await exchange.batchModify({
                        modifies: [
                            buildPerpsModifyOrder({
                                order: targetOrder,
                                asset: coinInfo.index,
                                szDecimals: coinInfo.szDecimals,
                                field: intent.field,
                                value: intent.value,
                            }),
                        ],
                    });
                    return getPerpsOrderNotificationResults(response, false, [
                        {
                            coin: targetOrder.coin,
                            side: targetOrder.side,
                            total: intent.field === 'size' ? intent.value : targetOrder.sz,
                        },
                    ]);
                }
                if (intent.kind === 'cancel-all') {
                    const selected = getTopLevelOpenOrders(
                        intent.coin ? orders.filter((order) => order.coin === targetCoin) : orders,
                    );
                    const cancels = selected.map((order) => ({
                        a: resolvePerpCoinIndex(order.coin, markets.data!),
                        o: order.oid,
                    }));
                    if (!cancels.length) throw new Error('There are no open orders.');

                    try {
                        await exchange.cancel({ cancels });
                    } catch (error) {
                        throw toPerpsBatchError(
                            error,
                            cancels.map(({ o }) => o),
                            orders,
                        );
                    }

                    return getPerpsCanceledOrderNotifications(
                        cancels.map(({ o }) => o),
                        orders,
                    );
                }
                if (intent.kind === 'close-all') {
                    const selected = intent.coin
                        ? positions.filter((position) => position.coin === targetCoin)
                        : positions;
                    const closeOrders = selected.flatMap((position) => {
                        const metadata = markets.data!;
                        const asset = resolvePerpCoinIndex(position.coin, metadata);
                        const universe = metadata.flatMap((entry) => entry.universe);
                        const meta = universe.find((entry) => entry.name === position.coin);
                        const size = new BigNumber(position.szi).abs();
                        const mark = size.gt(0)
                            ? new BigNumber(position.positionValue).dividedBy(size)
                            : new BigNumber(0);
                        if (asset < 0 || !meta || mark.lte(0)) return [];
                        return buildClosePositionOrder({
                            asset,
                            positionSize: position.szi,
                            price: mark.toFixed(),
                            size: canonicalizePerpsSize(size, meta.szDecimals),
                            szDecimals: meta.szDecimals,
                            orderType: 'market',
                        }).orders;
                    });
                    if (!closeOrders.length) throw new Error('There are no positions to close.');

                    try {
                        const response = await exchange.order(
                            withPerpsBuilderFee({ grouping: 'na', orders: closeOrders }, feeConfig?.builder),
                        );
                        return getPerpsOrderNotificationResults(response);
                    } catch (error) {
                        throw toPerpsBatchError(error);
                    }
                }
                if (!targetPosition || !coinInfo) throw new Error('The position is no longer available.');

                if (intent.kind === 'add-margin') {
                    if (targetPosition.leverage.type !== 'isolated')
                        throw new Error('Margin can only be added to isolated positions.');
                    const input = getAdjustMarginInputState({
                        amount,
                        mode: marginAdjustMode,
                        withdrawable,
                        currentMargin: targetPosition.marginUsed,
                        positionValue: targetPosition.positionValue,
                        leverage: targetPosition.leverage.value,
                        canRemove: coinInfo.marginMode !== 'strictIsolated',
                    });
                    if (!input.isValid || !input.submitAmount) {
                        if (input.error === 'below-minimum') throw new Error('The minimum margin amount is 0.01 USDC.');
                        if (input.error === 'exceeds-available')
                            throw new Error('The amount exceeds the available margin.');
                        if (input.error === 'remove-disabled')
                            throw new Error('Margin cannot be removed from this market.');
                        throw new Error('Enter a valid margin amount with no more than 2 decimal places.');
                    }
                    const value = new BigNumber(input.submitAmount);
                    const ntli = value
                        .multipliedBy(marginAdjustMode === 'remove' ? -1 : 1)
                        .multipliedBy(1e6)
                        .integerValue(BigNumber.ROUND_DOWN);
                    if (!ntli.isInteger() || ntli.abs().gt(Number.MAX_SAFE_INTEGER)) {
                        throw new Error('The margin amount is outside the supported range.');
                    }
                    await exchange.updateIsolatedMargin({
                        asset: coinInfo.index,
                        isBuy: new BigNumber(targetPosition.szi).gt(0),
                        ntli: ntli.toNumber(),
                    });
                    return;
                }
                if (intent.kind === 'edit-tpsl') {
                    if (!tpslSubmission?.canSubmit) throw new Error('Enter a valid TP/SL price.');
                    const isLong = new BigNumber(targetPosition.szi).gt(0);
                    if (tpslSubmission.cancelOrderIds.length) {
                        await exchange.cancel({
                            cancels: tpslSubmission.cancelOrderIds.map((oid) => ({ a: coinInfo.index, o: oid })),
                        });
                    }
                    await exchange.order(
                        withPerpsBuilderFee(
                            buildPerpsPositionTpsl({
                                asset: coinInfo.index,
                                isLong,
                                markPrice: markPrice ?? '0',
                                szDecimals: coinInfo.szDecimals,
                                tpPrice: tpslSubmission.tpPrice,
                                slPrice: tpslSubmission.slPrice,
                            }),
                            feeConfig?.builder,
                        ),
                    );
                    return;
                }

                const size = new BigNumber(amount || targetPosition.szi).abs();
                const closePrice = intent.kind === 'market-close' ? markPrice : price;
                if (!closePrice || new BigNumber(closePrice).lte(0)) throw new Error('Enter a limit price.');
                if (intent.kind === 'limit-close' && !validatePerpsPriceInput(closePrice, coinInfo.szDecimals)) {
                    throw new Error('Enter a valid limit price.');
                }
                if (!size.isFinite() || size.lte(0) || size.gt(new BigNumber(targetPosition.szi).abs()))
                    throw new Error('Enter a valid close size.');
                const response = await exchange.order(
                    withPerpsBuilderFee(
                        buildClosePositionOrder({
                            asset: coinInfo.index,
                            positionSize: targetPosition.szi,
                            price:
                                intent.kind === 'limit-close'
                                    ? canonicalizePerpsPrice(closePrice, coinInfo.szDecimals)
                                    : closePrice,
                            size: canonicalizePerpsSize(size, coinInfo.szDecimals),
                            szDecimals: coinInfo.szDecimals,
                            orderType: intent.kind === 'market-close' ? 'market' : 'limit',
                        }),
                        feeConfig?.builder,
                    ),
                );
                return getPerpsOrderNotificationResults(response, false, [
                    {
                        coin: targetCoin,
                        side: new BigNumber(targetPosition.szi).gt(0) ? 'A' : 'B',
                        total: size.toFixed(),
                    },
                ]);
            }),
        async onSuccess(orderNotifications, _variables, context) {
            await publishPerpsMutation(intent.kind, 'success', {
                address: context?.address ?? address ?? undefined,
                requestId: context?.requestId,
                orderNotifications,
                ...('coin' in intent ? { coin: intent.coin } : {}),
                ...('positionId' in intent ? { positionId: intent.positionId } : {}),
                ...('orderId' in intent ? { orderId: intent.orderId } : {}),
            });
            const didCloseWallet = await closeFireflyWallet();
            if (!didCloseWallet) enqueueSuccessMessage(<Trans>Action submitted.</Trans>);
            onClose();
        },
        async onError(error, _variables, context) {
            const rawMessage = error instanceof Error ? error.message : '';
            const message = resolvePerpsOrderErrorMessage(rawMessage) || t`Action failed.`;
            await publishPerpsMutation(intent.kind, 'failed', {
                message,
                address: context?.address ?? address ?? undefined,
                requestId: context?.requestId,
                ...(error instanceof PerpsBatchError
                    ? { partial: true, orderNotifications: error.orderNotifications, failedCount: error.failedCount }
                    : {}),
            });
            if (error instanceof PerpsBatchError && isRunningInIframe()) return;
            if (intent.kind === 'add-margin') enqueueErrorMessage(t`Action failed.`, { description: message });
            else enqueueErrorMessage(t`Order failed: ${message}`);
        },
    });
    const cancelTpslMutation = useMutation({
        async onMutate(orderId: number) {
            if (!address || !isRunningInIframe()) return;
            const requestId = crypto.randomUUID();
            await publishPerpsMutationStarted({
                requestId,
                address,
                operation: 'cancel-order',
                coins: [targetCoin],
                orderIds: [orderId],
            });
            return { requestId, address };
        },
        mutationFn: (orderId: number) =>
            withSkipPinCodeCheck(async () => {
                if (!walletClient || !coinInfo) throw new Error('Wallet or market is unavailable.');
                const exchange = client.createExchangeClient(walletClient as PerpsWalletClient);
                await exchange.cancel({ cancels: [{ a: coinInfo.index, o: orderId }] });
            }),
        async onSuccess(_response, orderId, context) {
            if (isRunningInIframe()) {
                await publishPerpsMutation('cancel-order', 'success', {
                    address: context?.address ?? address ?? undefined,
                    requestId: context?.requestId,
                    orderId: String(orderId),
                    orderNotifications: [{ orderId, status: 'canceled' }],
                    keepWalletOpen: true,
                });
            } else enqueueSuccessMessage(<Trans>TP/SL canceled.</Trans>);
        },
        onError(error, _orderId, context) {
            const rawMessage = error instanceof Error ? error.message : '';
            const message = resolvePerpsOrderErrorMessage(rawMessage) || t`Failed to cancel TP/SL.`;
            void publishPerpsMutation('cancel-order', 'failed', {
                address: context?.address ?? address ?? undefined,
                requestId: context?.requestId,
                message,
            });
            enqueueErrorMessage(t`Order failed: ${message}`);
        },
    });
    const confirmAction = async () => {
        try {
            if (address && isPerpsActionIntent(intent)) {
                await capturePerpsActionConfirmAndWait(intent, address, Number(amount) || 0);
            }
        } finally {
            mutation.mutate();
        }
    };
    const handleConfirm = () => void confirmAction();

    const isClose = intent.kind === 'market-close' || intent.kind === 'limit-close';
    const isConfirmation =
        intent.kind === 'cancel-order' || intent.kind === 'cancel-all' || intent.kind === 'close-all';

    if (intent.kind === 'add-margin' && targetPosition && coinInfo) {
        return (
            <PerpsAdjustMarginDrawer
                coin={targetCoin}
                szDecimals={coinInfo.szDecimals}
                amount={amount}
                mode={marginAdjustMode}
                markPrice={markPrice}
                currentMargin={targetPosition.marginUsed}
                positionSize={targetPosition.szi}
                positionValue={targetPosition.positionValue}
                leverage={targetPosition.leverage.value}
                maxLeverage={targetPosition.maxLeverage}
                marginTiers={coinInfo.marginTable?.marginTiers}
                withdrawable={withdrawable}
                canRemove={coinInfo.marginMode !== 'strictIsolated'}
                pending={mutation.isPending}
                onAmountChange={(value) => setAmount(normalizeDecimalInput(value, { maxDecimals: 2 }))}
                onModeChange={(value) => {
                    setMarginAdjustMode(value);
                    setAmount('');
                }}
                onClose={onClose}
                onConfirm={handleConfirm}
            />
        );
    }

    if (isClose && targetPosition && coinInfo) {
        const closePrice = intent.kind === 'market-close' ? (markPrice ?? '') : price;
        const closeSize = new BigNumber(amount || '0');
        const positionSize = new BigNumber(absolutePositionSize);
        const estimatedPnl =
            closeSize.isFinite() && closeSize.gt(0) && closePrice
                ? new BigNumber(closePrice)
                      .minus(targetPosition.entryPx)
                      .multipliedBy(closeSize)
                      .multipliedBy(new BigNumber(targetPosition.szi).gt(0) ? 1 : -1)
                : null;
        const canClose =
            canConfirmClose(closePrice, amount) &&
            closeSize.lte(positionSize) &&
            (closeSize.decimalPlaces() ?? 0) <= coinInfo.szDecimals &&
            (intent.kind === 'market-close' || validatePerpsPriceInput(price, coinInfo.szDecimals));
        return (
            <ClosePositionDrawer
                type={intent.kind === 'market-close' ? 'market' : 'limit'}
                coin={targetCoin}
                szDecimals={coinInfo.szDecimals}
                markPrice={markPrice}
                midPrice={midPrice}
                price={price}
                amount={amount}
                amountRatio={amountRatio}
                positionSize={absolutePositionSize}
                estimatedPnl={estimatedPnl}
                disabled={!canClose || mutation.isPending}
                pending={mutation.isPending}
                onPriceChange={(value) => {
                    closeDefaultsKeyRef.current = `${intent.kind}:${targetPosition.coin}:${targetPosition.szi}`;
                    const normalized = normalizePriceInput(value);
                    if (!normalized || validatePerpsPriceInput(normalized, coinInfo.szDecimals)) {
                        setPrice(normalized);
                    }
                }}
                onPriceCommit={() => {
                    if (price) setPrice(canonicalizePerpsPrice(price, coinInfo.szDecimals));
                }}
                onUseMid={() => {
                    closeDefaultsKeyRef.current = `${intent.kind}:${targetPosition.coin}:${targetPosition.szi}`;
                    if (midPrice) setPrice(canonicalizePerpsPrice(midPrice, coinInfo.szDecimals));
                }}
                onAmountChange={(value) => {
                    closeDefaultsKeyRef.current = `${intent.kind}:${targetPosition.coin}:${targetPosition.szi}`;
                    const normalized = normalizePerpsSizeInput(value, coinInfo.szDecimals);
                    if (normalized === null) return;
                    setAmount(normalized);
                    setAmountRatio(closeAmountToRatio(absolutePositionSize, normalized));
                }}
                onAmountCommit={() => {
                    if (amount) setAmount(canonicalizePerpsSize(amount, coinInfo.szDecimals));
                }}
                onRatioChange={(ratio) => {
                    closeDefaultsKeyRef.current = `${intent.kind}:${targetPosition.coin}:${targetPosition.szi}`;
                    setAmountRatio(ratio);
                    setAmount(closeRatioToAmount(absolutePositionSize, ratio, coinInfo.szDecimals));
                }}
                onCancel={onClose}
                onConfirm={handleConfirm}
            />
        );
    }

    if (intent.kind === 'edit-tpsl' && targetPosition && coinInfo) {
        const canSubmitTpsl = tpslSubmission?.canSubmit ?? false;
        return (
            <TpslDrawer
                coin={targetCoin}
                szDecimals={coinInfo.szDecimals}
                entryPrice={targetPosition.entryPx}
                markPrice={markPrice}
                liquidationPrice={targetPosition.liquidationPx}
                positionSize={absolutePositionSize}
                side={tpslSide}
                existingTp={replacingTp ? undefined : positionTpsl.tp}
                existingSl={replacingSl ? undefined : positionTpsl.sl}
                replacingTp={replacingTp}
                replacingSl={replacingSl}
                tpPrice={tpField.priceDisplay}
                slPrice={slField.priceDisplay}
                tpGain={tpField.gainDisplay}
                slGain={slField.gainDisplay}
                tpGainMethod={tpField.method}
                slGainMethod={slField.method}
                pending={mutation.isPending || cancelTpslMutation.isPending}
                canSubmit={canSubmitTpsl}
                onTpPriceChange={(value) => changeTpslPrice(tpField, value)}
                onSlPriceChange={(value) => changeTpslPrice(slField, value)}
                onTpGainChange={(value) => tpField.changeGain(normalizePriceInput(value))}
                onSlGainChange={(value) => slField.changeGain(normalizePriceInput(value))}
                onToggleTpGainMethod={toggleTpSlMethod}
                onToggleSlGainMethod={toggleTpSlMethod}
                onCancelTp={() => positionTpsl.tp && cancelTpslMutation.mutate(positionTpsl.tp.oid)}
                onCancelSl={() => positionTpsl.sl && cancelTpslMutation.mutate(positionTpsl.sl.oid)}
                onClose={onClose}
                onConfirm={handleConfirm}
            />
        );
    }

    if ((intent.kind === 'cancel-all' || intent.kind === 'close-all') && !isTargetLoading) {
        const isCancelAll = intent.kind === 'cancel-all';
        return (
            <Drawer
                open
                onOpenChange={(open) => {
                    if (!open) onClose();
                }}
            >
                <DrawerContent
                    className="mx-auto max-w-[800px] rounded-t-[36px] border border-line bg-primaryBottom text-main shadow-[0_16px_20px_rgba(64,61,87,0.1)] dark:shadow-none sm:rounded-t-[36px]"
                    bodyClassName="gap-4 overflow-visible px-4 pb-4 pt-2"
                >
                    <div className="flex flex-col items-center">
                        <div className="h-1 w-12 rounded-full bg-third" />
                        <DrawerTitle className="mt-3 flex-none self-stretch text-left text-xl font-bold leading-6 first:mr-0">
                            {isCancelAll ? <Trans>Cancel all orders</Trans> : <Trans>Close all positions</Trans>}
                        </DrawerTitle>
                    </div>
                    <DrawerDescription className="text-[13px] font-medium leading-[17px] text-second">
                        {isCancelAll ? (
                            <Trans>
                                This will cancel all your open orders, including take-profit and stop-loss orders.
                            </Trans>
                        ) : (
                            <Trans>
                                Your positions will all be closed at market price. Independent open orders won't be
                                affected. Related TP/SL orders are managed automatically by Hyperliquid. Options won't
                                be affected.
                            </Trans>
                        )}
                    </DrawerDescription>
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            type="button"
                            className="h-12 rounded-full border border-main text-sm font-bold leading-6 text-main"
                            onClick={onClose}
                        >
                            <Trans>Back</Trans>
                        </button>
                        <button
                            type="button"
                            disabled={mutation.isPending}
                            className="h-12 rounded-full bg-main text-base font-bold leading-6 text-primaryBottom disabled:opacity-40"
                            onClick={handleConfirm}
                        >
                            {mutation.isPending ? <Trans>Submitting…</Trans> : <Trans>Confirm</Trans>}
                        </button>
                    </div>
                </DrawerContent>
            </Drawer>
        );
    }

    if (intent.kind === 'cancel-order' && !isTargetLoading && !isTargetMissing) {
        return (
            <Drawer
                open
                onOpenChange={(open) => {
                    if (!open) onClose();
                }}
            >
                <DrawerContent
                    className="mx-auto max-w-[400px] rounded-t-[36px] border border-line bg-primaryBottom text-main shadow-[0_16px_20px_rgba(64,61,87,0.1)] outline-none focus:outline-none dark:shadow-none sm:rounded-t-[36px]"
                    bodyClassName="gap-4 overflow-visible px-4 pb-4 pt-2"
                >
                    <div className="flex flex-col items-center">
                        <div className="h-1 w-12 rounded-full bg-third" />
                        <DrawerTitle className="mt-3 flex-none self-stretch text-left text-xl font-bold leading-6 first:mr-0">
                            <Trans>Cancel order</Trans>
                        </DrawerTitle>
                    </div>
                    <DrawerDescription className="text-[13px] font-medium leading-[17px] text-second">
                        <Trans>This order will be submitted to Hyperliquid. Please confirm to continue.</Trans>
                    </DrawerDescription>
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            type="button"
                            className="h-12 rounded-full border border-main text-sm font-bold leading-6 text-main"
                            onClick={onClose}
                        >
                            <Trans>Back</Trans>
                        </button>
                        <button
                            type="button"
                            disabled={mutation.isPending}
                            className="h-12 rounded-full bg-main text-base font-bold leading-6 text-primaryBottom disabled:opacity-40"
                            onClick={handleConfirm}
                        >
                            {mutation.isPending ? <Trans>Submitting…</Trans> : <Trans>Confirm</Trans>}
                        </button>
                    </div>
                </DrawerContent>
            </Drawer>
        );
    }

    return (
        <Drawer
            open
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <DrawerContent
                className="mx-auto max-w-[800px] bg-primaryBottom text-main outline-none focus:outline-none focus-visible:outline-none"
                bodyClassName="px-4"
            >
                <DrawerHeader className="bg-primaryBottom">
                    <DrawerTitle>{titleForIntent(intent.kind)}</DrawerTitle>
                </DrawerHeader>
                {isTargetLoading ? (
                    <div className="flex h-32 items-center justify-center">
                        <LoadingIcon className="size-6 text-highlight" />
                    </div>
                ) : null}
                {isTargetMissing ? (
                    <p role="alert" className="rounded-lg bg-dangerBg p-4 text-sm text-danger">
                        <Trans>The position or order is no longer available. Refresh the web page and try again.</Trans>
                    </p>
                ) : null}
                {!isTargetLoading && !isTargetMissing && intent.kind === 'add-margin' ? (
                    <ActionInput label={<Trans>Amount</Trans>} value={amount} onChange={setAmount} suffix="USDC" />
                ) : null}
                {!isTargetLoading && !isTargetMissing && intent.kind === 'edit-tpsl' ? (
                    <div className="grid grid-cols-2 gap-2">
                        <ActionInput
                            label={<Trans>Take Profit</Trans>}
                            value={tpField.priceDisplay}
                            onChange={tpField.changePrice}
                            suffix="USDC"
                        />
                        <ActionInput
                            label={<Trans>Stop Loss</Trans>}
                            value={slField.priceDisplay}
                            onChange={slField.changePrice}
                            suffix="USDC"
                        />
                    </div>
                ) : null}
                {!isTargetLoading && !isTargetMissing && isClose ? (
                    <div className="space-y-3">
                        <ActionInput
                            label={<Trans>Size</Trans>}
                            value={amount}
                            onChange={setAmount}
                            placeholder={targetPosition ? new BigNumber(targetPosition.szi).abs().toFixed() : '0'}
                            suffix={targetCoinDisplayName}
                        />
                        {intent.kind === 'limit-close' ? (
                            <ActionInput
                                label={<Trans>Limit price</Trans>}
                                value={price}
                                onChange={setPrice}
                                suffix="USDC"
                            />
                        ) : null}
                    </div>
                ) : null}
                {!isTargetLoading && !isTargetMissing && intent.kind === 'modify-order' ? (
                    <div className="py-2">
                        <span className="block text-sm text-second">
                            {intent.field === 'size' ? <Trans>Size</Trans> : <Trans>Price</Trans>}
                        </span>
                        <div className="mt-2 flex flex-wrap items-baseline gap-2 text-lg font-semibold leading-6">
                            <span>
                                {!targetOrder || !coinInfo
                                    ? '--'
                                    : intent.field === 'size'
                                      ? formatPerpsSize(targetOrder.sz, coinInfo.szDecimals)
                                      : formatPerpsPrice(targetOrder.limitPx, coinInfo.szDecimals)}
                            </span>
                            <span aria-hidden className="text-third">
                                →
                            </span>
                            <span>
                                {!coinInfo
                                    ? '--'
                                    : intent.field === 'size'
                                      ? formatPerpsSize(intent.value, coinInfo.szDecimals)
                                      : formatPerpsPrice(intent.value, coinInfo.szDecimals)}
                            </span>
                            <span className="text-sm font-medium text-second">
                                {intent.field === 'size' ? targetCoinDisplayName : 'USDC'}
                            </span>
                        </div>
                        <p className="mt-3 text-[13px] leading-[17px] text-second">
                            <Trans>This action will be submitted to Hyperliquid.</Trans>
                        </p>
                    </div>
                ) : null}
                {!isTargetLoading && !isTargetMissing && isConfirmation ? (
                    <p className="rounded-lg bg-lightBg p-4 text-sm">
                        <Trans>This action will be submitted to Hyperliquid. Please confirm to continue.</Trans>
                    </p>
                ) : null}
                {!isTargetLoading ? (
                    <button
                        type="button"
                        disabled={isTargetMissing || mutation.isPending}
                        className="mb-2 mt-6 h-12 w-full rounded-full bg-main text-base font-bold text-primaryBottom disabled:opacity-40"
                        onClick={handleConfirm}
                    >
                        {mutation.isPending ? <Trans>Submitting…</Trans> : <Trans>Confirm</Trans>}
                    </button>
                ) : null}
            </DrawerContent>
        </Drawer>
    );
}

function PerpsDrawerFrame({
    title,
    children,
    onClose,
}: {
    title: React.ReactNode;
    children: React.ReactNode;
    onClose(): void;
}) {
    return (
        <Drawer
            open
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <DrawerContent
                className="mx-auto max-w-[400px] rounded-t-[36px] border border-line bg-primaryBottom text-main shadow-[0_16px_20px_rgba(64,61,87,0.1)] outline-none focus:outline-none dark:shadow-none sm:rounded-t-[36px]"
                bodyClassName="gap-4 overflow-visible px-4 pb-4 pt-2"
            >
                <div className="flex flex-col items-center">
                    <div className="h-1 w-12 rounded-full bg-third" />
                    <DrawerTitle className="mt-3 flex-none self-stretch text-left text-xl font-bold leading-6 first:mr-0">
                        {title}
                    </DrawerTitle>
                </div>
                {children}
            </DrawerContent>
        </Drawer>
    );
}

function PositionSizeSlider({ value, onChange }: { value: number; onChange(value: number): void }) {
    const steps = [0, 25, 50, 75, 100];
    return (
        <div className="relative h-6" aria-label="Close position percentage">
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
                        step <= value ? 'border-main' : 'border-third',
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
                aria-label="Close position percentage"
                className="absolute inset-0 z-20 size-full cursor-pointer opacity-0"
                onChange={(event) => onChange(Number(event.target.value))}
            />
        </div>
    );
}

function ClosePositionDrawer({
    type,
    coin,
    szDecimals,
    markPrice,
    midPrice,
    price,
    amount,
    amountRatio,
    positionSize,
    estimatedPnl,
    disabled,
    pending,
    onPriceChange,
    onPriceCommit,
    onUseMid,
    onAmountChange,
    onAmountCommit,
    onRatioChange,
    onCancel,
    onConfirm,
}: {
    type: 'market' | 'limit';
    coin: string;
    szDecimals: number;
    markPrice?: string;
    midPrice?: string;
    price: string;
    amount: string;
    amountRatio: number;
    positionSize: string;
    estimatedPnl: BigNumber | null;
    disabled: boolean;
    pending: boolean;
    onPriceChange(value: string): void;
    onPriceCommit(): void;
    onUseMid(): void;
    onAmountChange(value: string): void;
    onAmountCommit(): void;
    onRatioChange(value: number): void;
    onCancel(): void;
    onConfirm(): void;
}) {
    const pnlIsNegative = estimatedPnl?.isNegative() ?? false;
    const coinDisplayName = toPerpsCoinDisplayName(coin);
    return (
        <PerpsDrawerFrame
            title={type === 'market' ? <Trans>Market Close</Trans> : <Trans>Limit Close</Trans>}
            onClose={onCancel}
        >
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <TokenIcon
                        size={30}
                        symbol={coinDisplayName}
                        icon={resolvePerpsMarketIconUrl(coin)}
                        style={{
                            background: resolvePerpsMarketIconBackground(coin),
                            borderRadius: '50%',
                        }}
                    />
                    <span className="text-sm font-semibold leading-[14px]">
                        <Trans>Current Price</Trans>
                    </span>
                </div>
                <strong className="text-base font-semibold leading-5">
                    {formatPerpsPriceUsd(markPrice, szDecimals)}
                </strong>
            </div>
            {type === 'limit' ? (
                <LabeledCompactInput
                    label={<Trans>Price(USDC)</Trans>}
                    value={price}
                    onChange={onPriceChange}
                    onBlur={onPriceCommit}
                >
                    {midPrice ? (
                        <button type="button" className="text-highlight" onClick={onUseMid}>
                            <Trans>Mid</Trans>
                        </button>
                    ) : null}
                </LabeledCompactInput>
            ) : null}
            <div className="space-y-1">
                <LabeledCompactInput
                    label={<Trans>Amount({coinDisplayName})</Trans>}
                    value={amount}
                    onChange={onAmountChange}
                    onBlur={onAmountCommit}
                >
                    <span className="text-xs font-medium text-second">{coinDisplayName}</span>
                </LabeledCompactInput>
                <PositionSizeSlider value={amountRatio} onChange={onRatioChange} />
            </div>
            <MetaValueRow
                label={<Trans>Size</Trans>}
                value={`${formatPerpsSize(positionSize, szDecimals)} ${coinDisplayName}`}
            />
            <MetaValueRow
                label={<Trans>Est. Closed PnL</Trans>}
                value={formatPerpsPnlUsdc(estimatedPnl)}
                valueClassName={estimatedPnl ? (pnlIsNegative ? 'text-danger' : 'text-success') : undefined}
            />
            <div className="grid grid-cols-2 gap-4">
                <button
                    type="button"
                    className="h-12 rounded-full border border-main text-sm font-bold"
                    onClick={onCancel}
                >
                    <Trans>Cancel</Trans>
                </button>
                <button
                    type="button"
                    disabled={disabled}
                    className="h-12 rounded-full bg-main text-base font-bold text-primaryBottom disabled:opacity-40"
                    onClick={onConfirm}
                >
                    {pending ? <Trans>Submitting…</Trans> : <Trans>Confirm</Trans>}
                </button>
            </div>
        </PerpsDrawerFrame>
    );
}

function LabeledCompactInput({
    label,
    value,
    onChange,
    onBlur,
    children,
}: {
    label: React.ReactNode;
    value: string;
    onChange(value: string): void;
    onBlur?(): void;
    children?: React.ReactNode;
}) {
    return (
        <label className="flex items-center justify-between gap-2 text-[13px] font-medium leading-[17px] text-second">
            <span>{label}</span>
            <span className="flex h-10 w-[203px] items-center gap-2 rounded-lg border border-secondaryLine px-2 text-sm leading-[18px] text-main focus-within:border-highlight">
                <input
                    value={value}
                    inputMode="decimal"
                    className="min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 shadow-none outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none"
                    onChange={(event) => onChange(event.target.value)}
                    onBlur={onBlur}
                />
                {children}
            </span>
        </label>
    );
}

function MetaValueRow({
    label,
    value,
    valueClassName,
}: {
    label: React.ReactNode;
    value: React.ReactNode;
    valueClassName?: string;
}) {
    return (
        <div className="flex items-center justify-between text-[13px] font-medium leading-[17px] text-second">
            <span>{label}</span>
            <span className={cn('text-sm leading-[18px] text-main', valueClassName)}>{value}</span>
        </div>
    );
}

type TpslOrder = FrontendOpenOrdersResponse[number];

function TpslDrawer({
    coin,
    szDecimals,
    entryPrice,
    markPrice,
    liquidationPrice,
    positionSize,
    side,
    existingTp,
    existingSl,
    replacingTp,
    replacingSl,
    tpPrice,
    slPrice,
    tpGain,
    slGain,
    tpGainMethod,
    slGainMethod,
    pending,
    canSubmit,
    onTpPriceChange,
    onSlPriceChange,
    onTpGainChange,
    onSlGainChange,
    onToggleTpGainMethod,
    onToggleSlGainMethod,
    onCancelTp,
    onCancelSl,
    onClose,
    onConfirm,
}: {
    coin: string;
    szDecimals: number;
    entryPrice: string;
    markPrice?: string;
    liquidationPrice: string | null;
    positionSize: string;
    side: 'long' | 'short';
    existingTp?: TpslOrder;
    existingSl?: TpslOrder;
    /** Resting orders that the prefilled price will replace on confirm. */
    replacingTp?: TpslOrder;
    replacingSl?: TpslOrder;
    tpPrice: string;
    slPrice: string;
    tpGain: string;
    slGain: string;
    tpGainMethod: ComputeMethod;
    slGainMethod: ComputeMethod;
    pending: boolean;
    canSubmit: boolean;
    onTpPriceChange(value: string): void;
    onSlPriceChange(value: string): void;
    onTpGainChange(value: string): void;
    onSlGainChange(value: string): void;
    onToggleTpGainMethod(): void;
    onToggleSlGainMethod(): void;
    onCancelTp(): void;
    onCancelSl(): void;
    onClose(): void;
    onConfirm(): void;
}) {
    const coinDisplayName = toPerpsCoinDisplayName(coin);
    return (
        <PerpsDrawerFrame title={<Trans>TP/SL</Trans>} onClose={onClose}>
            <div className="space-y-2 text-xs font-medium leading-[14px]">
                <MetaValueRow label={<Trans>Symbol</Trans>} value={`${coinDisplayName}USDC`} />
                <MetaValueRow
                    label={<Trans>Entry Price(USDC)</Trans>}
                    value={formatPerpsPrice(entryPrice, szDecimals)}
                />
                <MetaValueRow label={<Trans>Mark Price(USDC)</Trans>} value={formatPerpsPrice(markPrice, szDecimals)} />
                <MetaValueRow
                    label={<Trans>Est. Liq. Price(USDC)</Trans>}
                    value={formatPerpsPrice(liquidationPrice, szDecimals)}
                />
            </div>
            {existingTp ? (
                <ExistingTpslRow
                    label={<Trans>Take profit</Trans>}
                    order={existingTp}
                    szDecimals={szDecimals}
                    entryPrice={entryPrice}
                    positionSize={positionSize}
                    side={side}
                    disabled={pending}
                    onCancel={onCancelTp}
                />
            ) : (
                <TpslInputRow
                    pricePlaceholder={t`TP Price`}
                    percentPlaceholder={t`Gain`}
                    sign="+"
                    price={tpPrice}
                    gain={tpGain}
                    gainMethod={tpGainMethod}
                    onPriceChange={onTpPriceChange}
                    onGainChange={onTpGainChange}
                    onToggleGainMethod={onToggleTpGainMethod}
                />
            )}
            {replacingTp ? <TpslReplacementHint order={replacingTp} szDecimals={szDecimals} isTp /> : null}
            {existingSl ? (
                <ExistingTpslRow
                    label={<Trans>Stop loss</Trans>}
                    order={existingSl}
                    szDecimals={szDecimals}
                    entryPrice={entryPrice}
                    positionSize={positionSize}
                    side={side}
                    disabled={pending}
                    onCancel={onCancelSl}
                />
            ) : (
                <TpslInputRow
                    pricePlaceholder={t`SL Price`}
                    percentPlaceholder={t`Loss`}
                    sign="-"
                    price={slPrice}
                    gain={slGain}
                    gainMethod={slGainMethod}
                    onPriceChange={onSlPriceChange}
                    onGainChange={onSlGainChange}
                    onToggleGainMethod={onToggleSlGainMethod}
                />
            )}
            {replacingSl ? <TpslReplacementHint order={replacingSl} szDecimals={szDecimals} isTp={false} /> : null}
            <button
                type="button"
                disabled={!canSubmit || pending}
                className="h-12 w-full rounded-full bg-main text-base font-bold leading-6 text-primaryBottom disabled:opacity-40"
                onClick={onConfirm}
            >
                {pending ? <Trans>Submitting…</Trans> : <Trans>Confirm</Trans>}
            </button>
        </PerpsDrawerFrame>
    );
}

function TpslReplacementHint({ order, szDecimals, isTp }: { order: TpslOrder; szDecimals: number; isTp: boolean }) {
    const price = formatPerpsPrice(order.triggerPx, szDecimals);
    return (
        <p className="text-xs font-medium leading-[14px] text-second">
            {isTp ? (
                <Trans>Replaces the current take profit at {price}</Trans>
            ) : (
                <Trans>Replaces the current stop loss at {price}</Trans>
            )}
        </p>
    );
}

function ExistingTpslRow({
    label,
    order,
    szDecimals,
    entryPrice,
    positionSize,
    side,
    disabled,
    onCancel,
}: {
    label: React.ReactNode;
    order: TpslOrder;
    szDecimals: number;
    entryPrice: string;
    positionSize: string;
    side: 'long' | 'short';
    disabled: boolean;
    onCancel(): void;
}) {
    const expectedPnl = computeTpslExpectedPnlUsd({
        entryPx: entryPrice,
        exitPx: order.triggerPx,
        positionSizeAbs: positionSize,
        side,
    });
    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-third">{label}</span>
                <div className="flex items-center gap-3">
                    <strong className="text-sm">{formatPerpsPrice(order.triggerPx, szDecimals)}</strong>
                    <button
                        type="button"
                        disabled={disabled}
                        className="text-sm font-semibold text-highlight disabled:opacity-40"
                        onClick={onCancel}
                    >
                        <Trans>Cancel</Trans>
                    </button>
                </div>
            </div>
            {expectedPnl ? (
                <p className={cn('text-right text-xs', expectedPnl.isNegative ? 'text-danger' : 'text-success')}>
                    {expectedPnl.isNegative ? '-' : '+'}${expectedPnl.amountText}
                </p>
            ) : null}
        </div>
    );
}

function TpslInputRow({
    pricePlaceholder,
    percentPlaceholder,
    sign,
    price,
    gain,
    gainMethod,
    onPriceChange,
    onGainChange,
    onToggleGainMethod,
}: {
    pricePlaceholder: string;
    percentPlaceholder: string;
    sign: '+' | '-';
    price: string;
    gain: string;
    gainMethod: ComputeMethod;
    onPriceChange(value: string): void;
    onGainChange(value: string): void;
    onToggleGainMethod(): void;
}) {
    const inputClassName =
        'min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-sm font-medium leading-[18px] text-main shadow-none outline-none ring-0 placeholder:text-third focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none';
    return (
        <div className="grid grid-cols-2 gap-2">
            <label className="flex h-8 items-center rounded-md border border-secondaryLine px-2 focus-within:border-highlight">
                <input
                    value={price}
                    inputMode="decimal"
                    placeholder={pricePlaceholder}
                    className={inputClassName}
                    onChange={(event) => onPriceChange(event.target.value)}
                />
            </label>
            <label className="flex h-8 items-center gap-1 rounded-md border border-secondaryLine px-2 focus-within:border-highlight">
                <span className="text-sm text-third">{sign}</span>
                <input
                    value={gain}
                    inputMode="decimal"
                    placeholder={percentPlaceholder}
                    className={cn(inputClassName, 'text-right')}
                    onChange={(event) => onGainChange(event.target.value)}
                />
                <button
                    type="button"
                    aria-label={gainMethod === 'ratio' ? 'Switch to USDC' : 'Switch to percentage'}
                    className="flex shrink-0 items-center gap-0.5 text-sm"
                    onClick={onToggleGainMethod}
                >
                    {gainMethod === 'ratio' ? '%' : '$'}
                    <TransferIcon className="size-3 text-third" />
                </button>
            </label>
        </div>
    );
}

function ActionInput({
    label,
    value,
    onChange,
    suffix,
    placeholder = '0',
}: {
    label: React.ReactNode;
    value: string;
    onChange(value: string): void;
    suffix: string;
    placeholder?: string;
}) {
    return (
        <label className="block">
            <span className="mb-1 block text-sm font-semibold">{label}</span>
            <div className="flex h-12 items-center rounded-lg border border-secondaryLine px-3 focus-within:border-highlight">
                <input
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    inputMode="decimal"
                    placeholder={placeholder}
                    className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none"
                />
                <span className="text-sm font-semibold">{suffix}</span>
            </div>
        </label>
    );
}
