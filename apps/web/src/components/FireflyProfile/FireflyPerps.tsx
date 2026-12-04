'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import { formatPerpsPercent } from '@dimensiondev/perps-core/utils';
import { Badge } from '@dimensiondev/ui/Badge';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { VirtualList } from '@dimensiondev/ui/VirtualList';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import BigNumber from 'bignumber.js';
import { memo, type ReactNode, useState } from 'react';

import { useOpenPerpsOrder } from '#/components/Perps/hooks/useOpenPerpsOrder.js';
import { type PerpsOpenPosition, usePerpsOpenPositions } from '#/components/Perps/hooks/usePerpsOpenPositions.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import { formatPerpsMarketUsd, formatPerpsPnlUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { PerpsPositionShareButton } from '#/components/Perps/PerpsPositionShareButton.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';

type Position = PerpsOpenPosition;

function formatPositionPrice(price: string | null | undefined) {
    const formatted = price ? formatPrice(price) : undefined;
    return formatted ? renderShrankPrice(formatted) : '--';
}

function PositionStat({
    label,
    align = 'start',
    children,
}: {
    label: ReactNode;
    align?: 'start' | 'end';
    children: ReactNode;
}) {
    return (
        <div className={cn('flex min-w-0 flex-col gap-0.5', { 'items-end text-right': align === 'end' })}>
            <dt className="flex items-center gap-1 text-xs font-normal leading-4 text-second">{label}</dt>
            {children}
        </div>
    );
}

interface PositionOwner {
    address: string;
    displayName: string;
    avatarUrl?: string;
}

interface PositionCardProps {
    position: Position;
    szDecimals?: number;
    /** Whose position it is; the share entry shows only when it is set. */
    owner?: PositionOwner;
}

const PositionCard = memo(function PositionCard({ position, szDecimals, owner }: PositionCardProps) {
    const [sizeInCoin, setSizeInCoin] = useState(false);
    const coinName = toPerpsCoinDisplayName(position.coin);
    const isLong = Number(position.szi) > 0;
    const isLoss = Number(position.unrealizedPnl) < 0;
    const roe = new BigNumber(position.returnOnEquity).times(100);
    // Position value over size is the mark price the value was computed at.
    const markPrice = new BigNumber(position.positionValue).div(new BigNumber(position.szi).abs());
    const pnl = formatPerpsPnlUsd(position.unrealizedPnl);
    const size = sizeInCoin
        ? { display: `${new BigNumber(position.szi).abs().toFixed()} ${coinName}`, exact: undefined }
        : formatPerpsMarketUsd(position.positionValue);
    const openPerpsOrder = useOpenPerpsOrder();
    const [{ loading: tradeLoading }, handleTrade] = useAsyncFn(
        () => openPerpsOrder(position.coin, isLong ? 'buy' : 'sell'),
        [openPerpsOrder, position.coin, isLong],
    );

    return (
        <div className="flex flex-col gap-3 rounded-2xl bg-bg p-3">
            <div className="flex items-center gap-2">
                <PerpsCoinIcon coin={position.coin} name={coinName} size={32} />
                {/* The badges wrap under the name on a narrow card instead of squeezing it out. */}
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1">
                    <span className="truncate text-[15px] font-semibold leading-[22px] text-main">{coinName}</span>
                    <Badge tone={isLong ? 'success' : 'danger'}>
                        {isLong ? <Trans>Long</Trans> : <Trans>Short</Trans>}
                    </Badge>
                    <Badge>
                        {position.leverage.value}x{' '}
                        {position.leverage.type === 'isolated' ? <Trans>Isolated</Trans> : <Trans>Cross</Trans>}
                    </Badge>
                </div>
                {/* Opens the order form on the same market and side. */}
                <ClickableButton
                    className="shrink-0 rounded-full bg-main px-3 py-1.5 text-xs font-bold leading-4 text-primaryBottom"
                    disabled={tradeLoading}
                    onClick={handleTrade}
                >
                    <Trans>Trade</Trans>
                </ClickableButton>
            </div>
            {/* Three fixed columns: long numbers are abbreviated so they never run into each other. */}
            <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)] gap-3 text-sm font-semibold tabular-nums leading-5">
                <PositionStat
                    label={
                        <>
                            <Trans>Size</Trans>
                            <button
                                type="button"
                                aria-label={sizeInCoin ? t`Show size in USD` : t`Show size in ${coinName}`}
                                className="shrink-0 text-second hover:text-main"
                                onClick={() => setSizeInCoin((value) => !value)}
                            >
                                <TransferIcon width={12} height={12} />
                            </button>
                        </>
                    }
                >
                    <dd className="truncate text-main" title={size.exact ?? size.display}>
                        {size.display}
                    </dd>
                </PositionStat>
                <PositionStat label={<Trans>Entry Price</Trans>}>
                    <dd className="truncate text-main">{formatPositionPrice(position.entryPx)}</dd>
                    <dd className="flex flex-wrap gap-x-1 text-xs font-medium leading-4 text-second">
                        <span className="whitespace-nowrap">
                            <Trans>Liq. Price</Trans>
                        </span>
                        <span className="whitespace-nowrap">{formatPositionPrice(position.liquidationPx)}</span>
                    </dd>
                </PositionStat>
                <PositionStat align="end" label={<Trans>PnL</Trans>}>
                    <dd
                        className={cn('max-w-full truncate', isLoss ? 'text-danger' : 'text-success')}
                        title={pnl.exact}
                    >
                        {pnl.display}
                    </dd>
                    <dd
                        className={cn(
                            'flex items-center gap-1 text-xs font-medium leading-4',
                            roe.isNegative() ? 'text-danger' : 'text-success',
                        )}
                    >
                        {roe.isNegative() ? '-' : '+'}
                        {formatPerpsPercent(roe.abs().toFixed())}
                        {owner ? (
                            <PerpsPositionShareButton
                                className="-my-1.5 -mr-1.5"
                                position={position}
                                markPrice={markPrice.isFinite() ? markPrice.toFixed() : undefined}
                                szDecimals={szDecimals}
                                address={owner.address}
                                owner={owner}
                            />
                        ) : null}
                    </dd>
                </PositionStat>
            </dl>
        </div>
    );
});

interface PerpsPositionsListProps {
    address: string | null | undefined;
    /** The name and avatar of whoever holds the positions; enables sharing them. */
    owner?: Omit<PositionOwner, 'address'>;
    className?: string;
}

function getPositionItemContent(
    position: Position,
    szDecimalsByCoin: Map<string, number>,
    owner: PositionOwner | undefined,
) {
    return (
        <div className="pb-3">
            <PositionCard position={position} szDecimals={szDecimalsByCoin.get(position.coin)} owner={owner} />
        </div>
    );
}

/** Open positions of an address across every Hyperliquid dex. */
export const PerpsPositionsList = memo(function PerpsPositionsList({
    address,
    owner,
    className,
}: PerpsPositionsListProps) {
    const { positions, szDecimalsByCoin, isLoading } = usePerpsOpenPositions(address);
    const positionOwner = owner && address ? { ...owner, address } : undefined;

    if (isLoading) return <Loading />;
    if (!positions.length) return <NoResultsFallback size="md" message={<Trans>No open positions</Trans>} />;

    return (
        <VirtualList
            className={className}
            data={positions}
            useWindowScroll
            computeItemKey={(_index, position) => position.coin}
            itemContent={(_index, position) => getPositionItemContent(position, szDecimalsByCoin, positionOwner)}
        />
    );
});

/** The Firefly account's open positions, on its profile's Assets tab. */
export const FireflyPerpsPositions = memo(function FireflyPerpsPositions() {
    const { evmAddress } = useFireflyProfile();
    return <PerpsPositionsList address={evmAddress} className="px-6 pb-4 pt-3" />;
});
