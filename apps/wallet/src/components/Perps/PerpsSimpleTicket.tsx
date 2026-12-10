import { AddCircleIcon } from '@dimensiondev/icons/AddCircleIcon';
import { formatPerpsPercent, formatPerpsPrice, formatPerpsUsd } from '@dimensiondev/perps-core/utils';
import { FilterChip, FilterChips } from '@dimensiondev/ui/FilterChips';
import { normalizeDecimalInput } from '@dimensiondev/utils/normalizeDecimalInput';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import BigNumber from 'bignumber.js';
import { memo } from 'react';

import { getPerpsLiquidationDistancePercent } from '#/components/Perps/perpsLiquidationDistance.js';
import {
    computePerpsSimpleOrder,
    getPerpsSimpleLeverageOptions,
    getPerpsSimpleMaxAmount,
    getPerpsSimpleMinimumAmount,
    getPerpsSimpleQuickAmounts,
    type PerpsSimpleOrder,
} from '#/components/Perps/perpsSimpleOrder.js';

type MarginMode = 'cross' | 'isolated';

interface TicketProps {
    coinDisplayName: string;
    direction: 'buy' | 'sell';
    /** The margin the user puts in, in USDC. */
    amount: string;
    onAmountChange(value: string): void;
    available: string | undefined;
    onDeposit(): void;
    feeRate: BigNumber.Value;
    leverage: number;
    marginMode: MarginMode;
    maxLeverage: number;
    /** Price and size decimals the order is sized with; quick amounts that round below the minimum are left out. */
    price: string | undefined;
    szDecimals: number | undefined;
    /**
     * With a position open in this market, its leverage and margin mode are used as they are; with
     * orders resting in it, the market's current setting is (changing it would change those orders).
     */
    lockedBy: 'position' | 'orders' | null;
    positionIsLong?: boolean;
    onLeverageChange(value: number): void;
    order: PerpsSimpleOrder;
    minimumOrderValue: number;
    disabled: boolean;
}

/**
 * The Simple order ticket's inputs: how much the user puts in (margin, not position size), quick
 * amounts sized for small balances, and a short leverage choice. Market orders only; the summary is
 * {@link PerpsSimpleSummary}.
 */
export const PerpsSimpleTicket = memo(function PerpsSimpleTicket({
    coinDisplayName,
    direction,
    amount,
    onAmountChange,
    available,
    onDeposit,
    feeRate,
    leverage,
    marginMode,
    maxLeverage,
    price,
    szDecimals,
    lockedBy,
    positionIsLong,
    onLeverageChange,
    order,
    minimumOrderValue,
    disabled,
}: TicketProps) {
    const maxAmount = getPerpsSimpleMaxAmount({ available, leverage, feeRate });
    const hasMaxAmount = new BigNumber(maxAmount).gt(0);
    const quickAmounts = getPerpsSimpleQuickAmounts(
        maxAmount,
        (value) =>
            computePerpsSimpleOrder({
                amount: String(value),
                leverage,
                price,
                szDecimals,
                feeRate,
                minimumOrderValue,
            }).error === null,
    );
    const isMaxSelected = hasMaxAmount && new BigNumber(amount || '0').eq(maxAmount);
    const amountValue = new BigNumber(amount || '0');
    const minimumAmount = getPerpsSimpleMinimumAmount(minimumOrderValue, leverage);
    const tradesAgainstPosition =
        lockedBy === 'position' && positionIsLong !== undefined && positionIsLong !== (direction === 'buy');

    return (
        <div className="mt-4 flex flex-col">
            <label className="flex flex-col gap-1.5">
                <span className="text-sm text-second">
                    <Trans>Amount you put in</Trans>
                </span>
                <span className="flex h-10 items-center rounded-md border border-secondaryLine px-2 focus-within:border-highlight">
                    <input
                        value={amount}
                        disabled={disabled}
                        onChange={(event) => {
                            const normalized = normalizeDecimalInput(event.target.value, { maxDecimals: 2 });
                            if (normalized !== null) onAmountChange(normalized);
                        }}
                        inputMode="decimal"
                        placeholder="0.00"
                        className="min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-sm text-main shadow-none outline-none ring-0 placeholder:text-third focus:border-0 focus:outline-none focus:ring-0"
                    />
                    <span className="shrink-0 text-xs font-medium">USDC</span>
                </span>
            </label>

            <FilterChips animated={false} className="mt-2" aria-label={t`Quick amounts`}>
                {quickAmounts.map((value) => (
                    <FilterChip
                        key={value}
                        shape="pill"
                        selected={amountValue.eq(value)}
                        disabled={disabled}
                        onClick={() => onAmountChange(String(value))}
                    >
                        ${value}
                    </FilterChip>
                ))}
                <FilterChip
                    shape="pill"
                    selected={isMaxSelected}
                    disabled={disabled || !hasMaxAmount}
                    onClick={() => onAmountChange(maxAmount)}
                >
                    <Trans>Max</Trans>
                </FilterChip>
            </FilterChips>

            <div className="mt-2 flex h-6 items-center justify-between text-sm">
                <span className="text-second">
                    <Trans>Available to Trade</Trans>
                </span>
                <button type="button" className="flex items-center gap-1 font-medium" onClick={onDeposit}>
                    {available === undefined ? '--' : formatPerpsUsd(available)}{' '}
                    <AddCircleIcon className="size-3 text-highlight" />
                </button>
            </div>

            {order.error === 'below-minimum' ? (
                <p className="mt-1 text-xs text-warn">
                    <Trans>
                        Positions start at {minimumOrderValue} USDC. At {leverage}x, put in at least {minimumAmount}{' '}
                        USDC.
                    </Trans>
                </p>
            ) : null}

            <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-second">
                    <Trans>Leverage</Trans>
                </span>
                <strong>
                    {leverage}x · {marginMode === 'cross' ? <Trans>Cross</Trans> : <Trans>Isolated</Trans>}
                </strong>
            </div>
            {lockedBy === 'position' ? (
                <p className="mt-1 text-xs text-second">
                    <Trans>
                        Your open {coinDisplayName} position sets this leverage and margin mode. Change them in
                        Advanced.
                    </Trans>
                </p>
            ) : lockedBy === 'orders' ? (
                <p className="mt-1 text-xs text-second">
                    <Trans>
                        Your open {coinDisplayName} orders use this leverage and margin mode. Change them in Advanced.
                    </Trans>
                </p>
            ) : (
                <>
                    <FilterChips animated={false} className="mt-2" aria-label={t`Leverage`}>
                        {getPerpsSimpleLeverageOptions(maxLeverage).map((value) => (
                            <FilterChip
                                key={value}
                                shape="pill"
                                selected={value === leverage}
                                disabled={disabled}
                                onClick={() => onLeverageChange(value)}
                            >
                                {value}x
                            </FilterChip>
                        ))}
                    </FilterChips>
                    <p className="mt-2 text-xs text-second">
                        <Trans>
                            Your position is {leverage}x the amount you put in, so every price move counts {leverage}x
                            toward your result. Isolated margin: only the amount you put in is at risk.
                        </Trans>
                    </p>
                </>
            )}
            {tradesAgainstPosition ? (
                <p className="mt-1 text-xs text-warn">
                    <Trans>This order goes against your open {coinDisplayName} position and reduces it first.</Trans>
                </p>
            ) : null}
        </div>
    );
});

interface SummaryProps {
    coinDisplayName: string;
    isLong: boolean;
    order: PerpsSimpleOrder;
    marginMode: MarginMode;
    /** The price the order is expected to fill at. */
    referencePrice: string | undefined;
    liquidationPrice: BigNumber | null;
    szDecimals: number | undefined;
}

/** What the Simple order means in plain words: its size, when it closes on its own, fees, worst case. */
export const PerpsSimpleSummary = memo(function PerpsSimpleSummary({
    coinDisplayName,
    isLong,
    order,
    marginMode,
    referencePrice,
    liquidationPrice,
    szDecimals,
}: SummaryProps) {
    const hasOrder = order.notional.gt(0);
    const distance = hasOrder ? getPerpsLiquidationDistancePercent({ referencePrice, liquidationPrice, isLong }) : null;
    const move = distance ? formatPerpsPercent(distance, { decimalPlaces: 1 }) : '';
    const price =
        liquidationPrice && szDecimals !== undefined ? `$${formatPerpsPrice(liquidationPrice, szDecimals)}` : '';

    return (
        <>
            <SummaryRow label={<Trans>Position size</Trans>} value={hasOrder ? formatPerpsUsd(order.notional) : '-'} />
            <SummaryRow label={<Trans>Est. fees</Trans>} value={hasOrder ? formatPerpsUsd(order.fee) : '-'} />
            <SummaryRow
                label={<Trans>Max you can lose</Trans>}
                value={
                    !hasOrder
                        ? '-'
                        : marginMode === 'isolated'
                          ? formatPerpsUsd(order.margin.plus(order.fee))
                          : t`Up to your perps balance`
                }
            />
            {distance && price ? (
                <p className="text-xs text-second">
                    {isLong ? (
                        <Trans>
                            Closes automatically if {coinDisplayName} falls about {move} (to {price}).
                        </Trans>
                    ) : (
                        <Trans>
                            Closes automatically if {coinDisplayName} rises about {move} (to {price}).
                        </Trans>
                    )}
                </p>
            ) : null}
        </>
    );
});

function SummaryRow({ label, value }: { label: React.ReactNode; value: string }) {
    return (
        <div className="flex items-center justify-between">
            <span className="text-second">{label}</span>
            <strong>{value}</strong>
        </div>
    );
}
