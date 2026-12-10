import { ChevronDoubleDownIcon } from '@dimensiondev/icons/ChevronDoubleDownIcon';
import { ChevronDoubleUpIcon } from '@dimensiondev/icons/ChevronDoubleUpIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import { selectPerpsPositionTpslOrders } from '@dimensiondev/perps/selectPerpsPositionTpslOrders';
import {
    formatPerpsPercent,
    formatPerpsPrice,
    formatPerpsReturnOnEquity,
    formatPerpsSize,
    formatPerpsUsd,
} from '@dimensiondev/perps-core/utils';
import { Badge } from '@dimensiondev/ui/Badge';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import type { ClearinghouseStateResponse, FrontendOpenOrdersResponse } from '@nktkas/hyperliquid/api/info';
import BigNumber from 'bignumber.js';
import { memo, useState } from 'react';

import {
    formatPerpsFundingPaymentUsd,
    formatPerpsMarginUsd,
    formatPerpsPnlUsd,
    getPerpsFundingPaymentPresentation,
} from '#/components/Perps/formatPerpsPresentation.js';
import { openPerpsMarketOnWeb } from '#/components/Perps/openPerpsMarketOnWeb.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/perpsCoin.js';
import { PerpsIntentButton } from '#/components/Perps/PerpsIntentButton.js';
import {
    getPerpsLiquidationDistancePercent,
    getPerpsLiquidationDistanceTone,
} from '#/components/Perps/perpsLiquidationDistance.js';

type Position = ClearinghouseStateResponse['assetPositions'][number]['position'];

function positionMarkPrice(liveMarkPrice: string | undefined, position: Position) {
    const markPrice = new BigNumber(liveMarkPrice ?? '');
    if (markPrice.isFinite() && markPrice.gt(0)) return markPrice.toFixed();
    const size = new BigNumber(position.szi).abs();
    if (!size.gt(0)) return undefined;
    return new BigNumber(position.positionValue).dividedBy(size).toFixed();
}

export function PositionMetric({
    label,
    value,
    align = 'left',
}: {
    label: React.ReactNode;
    value: React.ReactNode;
    align?: 'left' | 'right';
}) {
    return (
        <div className={cn('min-w-0', { 'text-right': align === 'right' })}>
            <div className="text-xs text-ui-v2-text-tertiary">{label}</div>
            <div
                className={cn('mt-0.5 font-mono text-sm font-semibold leading-5 text-ui-v2-text-primary', {
                    'flex justify-end': align === 'right',
                })}
            >
                {value}
            </div>
        </div>
    );
}

/**
 * Open-position card of the perps account page (Figma 2687:22051/2687:22071),
 * also reused on the wallets-home Perps tab. Collapsed by default: header,
 * one Size row and the Market Close action; expands in place to the full
 * metrics grid.
 */
export const PositionCard = memo(function PositionCard({
    position,
    orders,
    szDecimals,
    markPrice,
    defaultCollapsed = true,
    onViewOrders,
}: {
    position: Position;
    orders: FrontendOpenOrdersResponse;
    szDecimals: number;
    markPrice?: string;
    defaultCollapsed?: boolean;
    onViewOrders: () => void;
}) {
    const isLong = new BigNumber(position.szi).gte(0);
    const pnl = new BigNumber(position.unrealizedPnl);
    const fundingPayment = getPerpsFundingPaymentPresentation(position.cumFunding.sinceOpen);
    const formattedFundingPayment = formatPerpsFundingPaymentUsd(position.cumFunding.sinceOpen);
    const formattedMargin = formatPerpsMarginUsd(position.marginUsed);
    const formattedPnl = formatPerpsPnlUsd(position.unrealizedPnl);
    const { tp, sl, hasAttachedTpslOrders } = selectPerpsPositionTpslOrders({ coin: position.coin, orders });
    const showAttachedOrders = hasAttachedTpslOrders && !tp && !sl;
    const coin = `${position.coin}-USDC`;
    const coinDisplayName = toPerpsCoinDisplayName(position.coin);
    const positionId = position.coin;
    const [collapsed, setCollapsed] = useState(defaultCollapsed);
    const [sizeInUsd, setSizeInUsd] = useState(false);
    const currentMarkPrice = positionMarkPrice(markPrice, position);
    const liquidationDistance = getPerpsLiquidationDistancePercent({
        referencePrice: currentMarkPrice,
        liquidationPrice: position.liquidationPx,
        isLong,
    });
    const liquidationDistanceLabel = liquidationDistance
        ? formatPerpsPercent(liquidationDistance, { decimalPlaces: 1 })
        : undefined;

    return (
        <article className="ui-v2 rounded-2xl bg-ui-v2-surface-base p-3 text-main">
            <div className="flex h-9 flex-col justify-between">
                <div className="flex items-center justify-between">
                    <button
                        type="button"
                        className="flex items-center gap-1 text-sm font-semibold"
                        onClick={() => void openPerpsMarketOnWeb(coin)}
                    >
                        {coinDisplayName}
                        <ChevronRightIcon className="size-3" />
                    </button>
                    <span className="text-xs text-ui-v2-text-tertiary">
                        <Trans>PnL</Trans>
                    </span>
                </div>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                        <span
                            className={cn(
                                'rounded-full px-1.5 py-0.5 text-xs font-medium leading-4',
                                isLong
                                    ? 'bg-ui-v2-text-success/10 text-ui-v2-text-success'
                                    : 'bg-ui-v2-text-danger/10 text-ui-v2-text-danger',
                            )}
                        >
                            {isLong ? <Trans>Long</Trans> : <Trans>Short</Trans>}
                        </span>
                        <Badge>
                            {position.leverage.type === 'isolated' ? <Trans>Isolated</Trans> : <Trans>Cross</Trans>}
                        </Badge>
                        <Badge>{position.leverage.value}x</Badge>
                    </div>
                    <strong
                        className={cn(
                            'font-mono text-sm font-semibold leading-5',
                            pnl.gte(0) ? 'text-ui-v2-text-success' : 'text-ui-v2-text-danger',
                        )}
                    >
                        <span aria-label={formattedPnl.exact} title={formattedPnl.exact}>
                            {formattedPnl.display}
                        </span>{' '}
                        ({formatPerpsReturnOnEquity(position.returnOnEquity)})
                    </strong>
                </div>
            </div>

            {collapsed ? (
                <>
                    <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1 text-xs text-ui-v2-text-tertiary">
                            <button
                                type="button"
                                aria-label={sizeInUsd ? `Show size in ${coinDisplayName}` : 'Show size in USDC'}
                                className="flex items-center gap-0.5"
                                onClick={() => setSizeInUsd((value) => !value)}
                            >
                                <Trans>Size</Trans>({sizeInUsd ? 'USDC' : coinDisplayName})
                                <TransferIcon className="size-4" />
                            </button>
                            <span className="font-mono text-sm font-semibold leading-5 text-ui-v2-text-primary">
                                {sizeInUsd
                                    ? formatPerpsUsd(position.positionValue)
                                    : formatPerpsSize(new BigNumber(position.szi).abs(), szDecimals)}
                            </span>
                        </div>
                        <IconButton
                            icon={ChevronDoubleDownIcon}
                            label={t`Expand position`}
                            aria-expanded={false}
                            size="lg"
                            className="text-ui-v2-text-primary"
                            onClick={() => setCollapsed(false)}
                        />
                    </div>
                    <PerpsIntentButton
                        className="mt-3 h-11 w-full rounded-full bg-ui-v2-action-primary text-sm font-medium text-ui-v2-text-on-brand"
                        intent={{ kind: 'market-close', coin, positionId }}
                    >
                        <Trans>Market Close</Trans>
                    </PerpsIntentButton>
                </>
            ) : (
                <>
                    <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-3">
                        <PositionMetric
                            label={
                                <button
                                    type="button"
                                    aria-label={sizeInUsd ? `Show size in ${coinDisplayName}` : 'Show size in USDC'}
                                    className="flex items-center gap-0.5"
                                    onClick={() => setSizeInUsd((value) => !value)}
                                >
                                    <Trans>Size</Trans>({sizeInUsd ? 'USDC' : coinDisplayName})
                                    <TransferIcon className="size-4" />
                                </button>
                            }
                            value={
                                sizeInUsd
                                    ? formatPerpsUsd(position.positionValue)
                                    : formatPerpsSize(new BigNumber(position.szi).abs(), szDecimals)
                            }
                        />
                        <PositionMetric
                            label={<Trans>Margin</Trans>}
                            value={
                                position.leverage.type === 'isolated' ? (
                                    <PerpsIntentButton
                                        className="flex items-center gap-1"
                                        intent={{ kind: 'add-margin', coin, positionId }}
                                    >
                                        <span aria-label={formattedMargin.exact} title={formattedMargin.exact}>
                                            {formattedMargin.display}
                                        </span>{' '}
                                        <EditIcon className="size-4" />
                                    </PerpsIntentButton>
                                ) : (
                                    <span aria-label={formattedMargin.exact} title={formattedMargin.exact}>
                                        {formattedMargin.display}
                                    </span>
                                )
                            }
                        />
                        <PositionMetric
                            align="right"
                            label={<Trans>Funding</Trans>}
                            value={
                                <span
                                    className={cn({
                                        'text-ui-v2-text-success': fundingPayment.direction === 'positive',
                                        'text-ui-v2-text-danger': fundingPayment.direction === 'negative',
                                    })}
                                >
                                    <span
                                        aria-label={formattedFundingPayment.exact}
                                        title={formattedFundingPayment.exact}
                                    >
                                        {formattedFundingPayment.display}
                                    </span>
                                </span>
                            }
                        />
                        <PositionMetric
                            label={<Trans>Entry Price</Trans>}
                            value={formatPerpsPrice(position.entryPx, szDecimals)}
                        />
                        <PositionMetric
                            label={<Trans>Mark Price</Trans>}
                            value={formatPerpsPrice(currentMarkPrice, szDecimals)}
                        />
                        <PositionMetric
                            align="right"
                            label={<Trans>Liq. Price</Trans>}
                            value={
                                position.liquidationPx ? (
                                    <span className="flex flex-col items-end gap-0.5">
                                        {formatPerpsPrice(position.liquidationPx, szDecimals)}
                                        {liquidationDistance && liquidationDistanceLabel ? (
                                            <Badge tone={getPerpsLiquidationDistanceTone(liquidationDistance)}>
                                                <Trans>{liquidationDistanceLabel} away</Trans>
                                            </Badge>
                                        ) : null}
                                    </span>
                                ) : (
                                    'N/A'
                                )
                            }
                        />
                    </div>

                    <div className="mt-3 flex items-center gap-1 text-xs text-ui-v2-text-tertiary">
                        <Trans>TP/SL</Trans>
                        {showAttachedOrders ? (
                            <button
                                type="button"
                                className="text-sm font-semibold text-highlight"
                                onClick={onViewOrders}
                            >
                                <Trans>View orders</Trans>
                            </button>
                        ) : tp || sl ? (
                            <strong className="font-mono text-sm font-semibold text-ui-v2-text-primary">
                                <span className="text-ui-v2-text-success">
                                    {tp ? formatPerpsPrice(tp.triggerPx, szDecimals) : '--'}
                                </span>
                                {' / '}
                                <span className="text-ui-v2-text-danger">
                                    {sl ? formatPerpsPrice(sl.triggerPx, szDecimals) : '--'}
                                </span>
                            </strong>
                        ) : (
                            <strong className="text-sm font-semibold text-main">--/--</strong>
                        )}
                        <IconButton
                            icon={ChevronDoubleUpIcon}
                            label={t`Collapse position`}
                            aria-expanded
                            size="lg"
                            className="ml-auto text-ui-v2-text-primary"
                            onClick={() => setCollapsed(true)}
                        />
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-3">
                        <PerpsIntentButton
                            className="h-8 rounded-full bg-ui-v2-surface-elevated text-small font-medium text-ui-v2-text-primary"
                            intent={{ kind: 'edit-tpsl', coin, positionId }}
                        >
                            <Trans>TP/SL</Trans>
                        </PerpsIntentButton>
                        <PerpsIntentButton
                            className="h-8 rounded-full bg-ui-v2-surface-elevated text-small font-medium text-ui-v2-text-primary"
                            intent={{ kind: 'limit-close', coin, positionId }}
                        >
                            <Trans>Limit Close</Trans>
                        </PerpsIntentButton>
                        <PerpsIntentButton
                            className="h-8 rounded-full bg-ui-v2-surface-elevated text-small font-medium text-ui-v2-text-primary"
                            intent={{ kind: 'market-close', coin, positionId }}
                        >
                            <Trans>Market Close</Trans>
                        </PerpsIntentButton>
                    </div>
                </>
            )}
        </article>
    );
});
