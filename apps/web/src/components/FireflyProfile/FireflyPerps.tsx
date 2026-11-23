'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import { formatPerpsPercent, formatPerpsPnl } from '@dimensiondev/perps-core/utils';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import BigNumber from 'bignumber.js';
import { memo, type ReactNode, useState } from 'react';

import { useOpenPerpsOrder } from '#/components/Perps/hooks/useOpenPerpsOrder.js';
import { type PerpsOpenPosition, usePerpsOpenPositions } from '#/components/Perps/hooks/usePerpsOpenPositions.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';

type Position = PerpsOpenPosition;

// Figma 1773:32392 uses the new palette, which has no Tailwind tokens yet.
const TEXT_SUCCESS = 'text-[#0CBB75]';
const TEXT_LOSS = 'text-[#EC4E9D]';
const TEXT_SECONDARY = 'text-[#3E454B] dark:text-second';
const TEXT_TERTIARY = 'text-[#868F97]';

function Tag({ className, children }: { className?: string; children: ReactNode }) {
    return (
        <span className={cn('rounded-full px-1.5 py-0.5 text-xs font-medium leading-4', TEXT_SECONDARY, className)}>
            {children}
        </span>
    );
}

/** `+$99.99(+10.17%)`: unrealized PnL and its return on the position's margin. */
function formatPnl(position: Position) {
    const roe = new BigNumber(position.returnOnEquity).times(100);
    const sign = roe.isNegative() ? '-' : '+';
    return `${formatPerpsPnl(position.unrealizedPnl)}(${sign}${formatPerpsPercent(roe.abs().toFixed())})`;
}

const PositionCard = memo(function PositionCard({ position }: { position: Position }) {
    const [sizeInCoin, setSizeInCoin] = useState(false);
    const coinName = toPerpsCoinDisplayName(position.coin);
    const isLong = Number(position.szi) > 0;
    const isLoss = Number(position.unrealizedPnl) < 0;
    const openPerpsOrder = useOpenPerpsOrder();
    const [{ loading: tradeLoading }, handleTrade] = useAsyncFn(
        () => openPerpsOrder(position.coin, isLong ? 'buy' : 'sell'),
        [openPerpsOrder, position.coin, isLong],
    );

    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-[#F6F8FA] p-3 dark:bg-bg">
            {/* The basis is the width the position needs; a narrower card wraps the Trade button below it. */}
            <div className="flex min-w-0 flex-1 basis-[300px] items-center gap-3">
                <PerpsCoinIcon coin={position.coin} name={coinName} size={40} />
                <div className="flex min-w-0 flex-1 items-end justify-between gap-3">
                    <div className="flex min-w-0 flex-col">
                        {/* The tags wrap under the name on a narrow card instead of squeezing it out. */}
                        <div className="flex flex-wrap items-center gap-x-1">
                            <span className="text-[15px] font-semibold leading-[22px] text-main">{coinName}</span>
                            <div className="flex shrink-0 items-center gap-1">
                                <Tag
                                    className={
                                        isLong
                                            ? cn('bg-[#0CBB75]/[.12]', TEXT_SUCCESS)
                                            : 'bg-[#FA4646]/[.12] text-[#FA4646]'
                                    }
                                >
                                    {isLong ? <Trans>Long</Trans> : <Trans>Short</Trans>}
                                </Tag>
                                <Tag>
                                    {position.leverage.type === 'isolated' ? (
                                        <Trans>Isolated</Trans>
                                    ) : (
                                        <Trans>Cross</Trans>
                                    )}
                                </Tag>
                                <Tag>{position.leverage.value}x</Tag>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 text-sm leading-5">
                            <span className={cn('font-medium', TEXT_TERTIARY)}>
                                <Trans>Size</Trans>
                            </span>
                            <span className={cn('font-mono font-semibold', TEXT_SECONDARY)}>
                                {sizeInCoin
                                    ? `${new BigNumber(position.szi).abs().toFixed()} ${coinName}`
                                    : `$${formatPrice(position.positionValue)}`}
                            </span>
                            <button
                                type="button"
                                aria-label={sizeInCoin ? t`Show size in USD` : t`Show size in ${coinName}`}
                                className={cn('shrink-0', TEXT_SECONDARY)}
                                onClick={() => setSizeInCoin((value) => !value)}
                            >
                                <TransferIcon width={14} height={14} />
                            </button>
                        </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1 text-sm leading-5">
                        <span className={cn('font-medium uppercase', TEXT_TERTIARY)}>
                            <Trans>PnL</Trans>
                        </span>
                        <span className={cn('font-mono font-semibold', isLoss ? TEXT_LOSS : TEXT_SUCCESS)}>
                            {formatPnl(position)}
                        </span>
                    </div>
                </div>
            </div>
            {/* Opens the order form on the same market and side. */}
            <ClickableButton
                className="ml-auto shrink-0 rounded-full bg-main px-3 py-1.5 text-xs font-bold leading-4 text-primaryBottom"
                disabled={tradeLoading}
                onClick={handleTrade}
            >
                <Trans>Trade</Trans>
            </ClickableButton>
        </div>
    );
});

interface PerpsPositionsListProps {
    address: string | null | undefined;
    className?: string;
}

/** Open positions of an address across every Hyperliquid dex (Figma 1773:32392). */
export const PerpsPositionsList = memo(function PerpsPositionsList({ address, className }: PerpsPositionsListProps) {
    const { positions, isLoading } = usePerpsOpenPositions(address);

    if (isLoading) return <Loading />;
    if (!positions.length) return <NoResultsFallback size="md" message={<Trans>No open positions</Trans>} />;

    return (
        <div className={cn('flex flex-col gap-4', className)}>
            {positions.map((position) => (
                <PositionCard key={position.coin} position={position} />
            ))}
        </div>
    );
});

/** The Firefly account's open positions, on its profile's Assets tab. */
export const FireflyPerpsPositions = memo(function FireflyPerpsPositions() {
    const { evmAddress } = useFireflyProfile();
    return <PerpsPositionsList address={evmAddress} className="px-6 pb-4 pt-3" />;
});
