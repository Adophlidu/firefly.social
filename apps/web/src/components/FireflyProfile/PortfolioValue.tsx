import { ArrowDownIcon } from '@dimensiondev/icons/ArrowDownIcon';
import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { cn } from '@dimensiondev/utils/cn';
import { BigNumber } from 'bignumber.js';
import { memo } from 'react';

/** `$3,200.32` with the cents de-emphasized; truncated to cents like the wallet (FW-8181). */
export const PortfolioValue = memo(function PortfolioValue({
    value,
    className,
    centsClassName,
}: {
    value: string | number | undefined;
    className?: string;
    centsClassName?: string;
}) {
    const amount = BigNumber(value ?? 0);
    const [whole, cents] = (amount.isFinite() ? amount : BigNumber(0))
        .decimalPlaces(2, BigNumber.ROUND_DOWN)
        .toFormat(2)
        .split('.');
    return (
        <span className={cn('font-mono font-medium text-main', className)}>
            ${whole}
            <span className={cn('text-second', centsClassName)}>.{cents}</span>
        </span>
    );
});

/** A 24h change already multiplied by 100 (`"-0.33"` is −0.33%), with an arrow and green/red tone. */
export const PortfolioPercent = memo(function PortfolioPercent({
    percent,
    className,
}: {
    percent: string | number | undefined;
    className?: string;
}) {
    const value = Number(percent) || 0;
    const Icon = value < 0 ? ArrowDownIcon : ArrowUpIcon;
    return (
        <span
            className={cn(
                'inline-flex items-center gap-0.5 font-mono text-xs font-medium',
                value < 0 ? 'text-danger' : 'text-success',
                className,
            )}
        >
            <Icon width={12} height={12} />
            {Math.abs(value).toFixed(2)}%
        </span>
    );
});
