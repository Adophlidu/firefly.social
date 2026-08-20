import {
    formatPerpsPrice,
    formatPerpsUsd,
    resolvePerpsMarketIconBackground,
    resolvePerpsMarketIconUrl,
} from '@dimensiondev/perps-core/utils';
import { Trans } from '@lingui/react/macro';
import type { MarginTableResponse } from '@nktkas/hyperliquid';
import BigNumber from 'bignumber.js';

import {
    type AdjustMarginMode,
    getAdjustMarginInputState,
    MIN_ISOLATED_MARGIN_ADJUST_USD,
} from '#/components/Perps/adjustMarginInput.js';
import { formatPerpsPriceUsd } from '#/components/Perps/formatPerpsPresentation.js';
import { calculateIsolatedLiquidationPrice } from '#/components/Perps/isolatedLiquidationPrice.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/perpsCoin.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import { Drawer, DrawerContent, DrawerTitle } from '#/components/ui/drawer.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '#/components/ui/select.js';

interface Props {
    coin: string;
    szDecimals: number;
    amount: string;
    mode: AdjustMarginMode;
    markPrice?: string;
    currentMargin: string;
    positionSize: string;
    positionValue: string;
    leverage: number;
    maxLeverage: number;
    marginTiers?: MarginTableResponse['marginTiers'];
    withdrawable?: string;
    canRemove: boolean;
    pending: boolean;
    onAmountChange(value: string): void;
    onModeChange(value: AdjustMarginMode): void;
    onClose(): void;
    onConfirm(): void;
}

export function PerpsAdjustMarginDrawer({
    coin,
    szDecimals,
    amount,
    mode,
    markPrice,
    currentMargin,
    positionSize,
    positionValue,
    leverage,
    maxLeverage,
    marginTiers,
    withdrawable,
    canRemove,
    pending,
    onAmountChange,
    onModeChange,
    onClose,
    onConfirm,
}: Props) {
    const coinDisplayName = toPerpsCoinDisplayName(coin);
    const state = getAdjustMarginInputState({
        amount,
        mode,
        withdrawable,
        currentMargin,
        positionValue,
        leverage,
        canRemove,
    });
    const estimatedLiquidationPrice =
        state.newTotal && markPrice
            ? calculateIsolatedLiquidationPrice({
                  isLong: new BigNumber(positionSize).gt(0),
                  referencePrice: markPrice,
                  size: positionSize,
                  margin: state.newTotal,
                  maxLeverage,
                  marginTiers,
              })
            : null;
    const availableLabel = mode === 'add' ? <Trans>Available to add</Trans> : <Trans>Available to remove</Trans>;
    const errorLabel =
        state.error === 'below-minimum' ? (
            <Trans>Minimum ${MIN_ISOLATED_MARGIN_ADJUST_USD.toFixed(2)}</Trans>
        ) : state.error === 'exceeds-available' ? (
            <Trans>Amount exceeds the available margin</Trans>
        ) : state.error === 'too-precise' ? (
            <Trans>Enter no more than 2 decimal places</Trans>
        ) : state.error === 'remove-disabled' ? (
            <Trans>Margin cannot be removed from this market</Trans>
        ) : null;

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
                        {mode === 'add' ? <Trans>Add to Position</Trans> : <Trans>Remove from Position</Trans>}
                    </DrawerTitle>
                </div>

                <div className="flex items-center justify-between gap-2">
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

                <div className="overflow-hidden rounded-2xl border border-secondaryLine py-3">
                    <div className="space-y-1 px-3">
                        <div className="flex min-h-10 items-center justify-between gap-2">
                            <span className="shrink-0 text-[13px] font-medium leading-[17px] text-second">
                                <Trans>Amount</Trans>
                            </span>
                            <div className="flex h-10 w-[220px] min-w-0 items-center rounded-lg border border-secondaryLine px-2 focus-within:border-highlight">
                                <span className="text-sm font-medium">$</span>
                                <input
                                    value={amount}
                                    inputMode="decimal"
                                    aria-label="Margin amount"
                                    className="min-w-0 flex-1 appearance-none border-0 bg-transparent px-1 text-right text-sm font-medium shadow-none outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0"
                                    onChange={(event) => onAmountChange(event.target.value)}
                                    onBlur={() => {
                                        if (amount)
                                            onAmountChange(new BigNumber(amount).toFixed(2, BigNumber.ROUND_DOWN));
                                    }}
                                />
                                <button
                                    type="button"
                                    disabled={!state.available.gt(0)}
                                    className="px-1.5 text-xs font-semibold text-highlight disabled:opacity-40"
                                    onClick={() =>
                                        onAmountChange(state.available.decimalPlaces(2, BigNumber.ROUND_DOWN).toFixed())
                                    }
                                >
                                    <Trans>MAX</Trans>
                                </button>
                                <Select value={mode} onValueChange={(value) => onModeChange(value as AdjustMarginMode)}>
                                    <SelectTrigger className="h-8 w-[76px] shrink-0 border-0 px-1.5 text-xs font-semibold shadow-none">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="min-w-[96px] bg-primaryBottom" viewPortClassName="h-auto">
                                        <SelectItem value="add">
                                            <Trans>Add</Trans>
                                        </SelectItem>
                                        <SelectItem value="remove" disabled={!canRemove}>
                                            <Trans>Remove</Trans>
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        {errorLabel ? (
                            <p role="alert" className="text-right text-xs text-danger">
                                {errorLabel}
                            </p>
                        ) : null}
                        <MarginValueRow label={<Trans>Current Margin</Trans>} value={formatPerpsUsd(currentMargin)} />
                        <MarginValueRow label={availableLabel} value={formatPerpsUsd(state.available)} />
                        <MarginValueRow
                            label={<Trans>Est. Liquidation</Trans>}
                            value={
                                estimatedLiquidationPrice
                                    ? `$${formatPerpsPrice(estimatedLiquidationPrice, szDecimals)}`
                                    : '--'
                            }
                        />
                    </div>
                    <div className="my-1 border-t border-secondaryLine" />
                    <div className="px-3">
                        <MarginValueRow
                            label={<Trans>New Total</Trans>}
                            value={state.newTotal ? formatPerpsUsd(state.newTotal) : '--'}
                        />
                    </div>
                </div>

                <div className="flex gap-4">
                    <button
                        type="button"
                        className="h-12 flex-1 rounded-full border border-main text-sm font-bold text-main"
                        onClick={onClose}
                    >
                        <Trans>Cancel</Trans>
                    </button>
                    <button
                        type="button"
                        disabled={!state.isValid || pending}
                        className="h-12 flex-1 rounded-full bg-main text-base font-bold text-primaryBottom disabled:opacity-40"
                        onClick={onConfirm}
                    >
                        {pending ? (
                            <Trans>Submitting…</Trans>
                        ) : mode === 'add' ? (
                            <Trans>Add</Trans>
                        ) : (
                            <Trans>Remove</Trans>
                        )}
                    </button>
                </div>
            </DrawerContent>
        </Drawer>
    );
}

function MarginValueRow({ label, value }: { label: React.ReactNode; value: string }) {
    return (
        <div className="flex min-h-10 items-center justify-between gap-4">
            <span className="text-[13px] font-medium leading-[17px] text-second">{label}</span>
            <span className="text-right text-sm font-medium leading-[18px] text-main">{value}</span>
        </div>
    );
}
