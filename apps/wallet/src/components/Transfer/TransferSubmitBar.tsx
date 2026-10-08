import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { Button } from '#/components/Button.js';
import { FeeRow, type FeeValue } from '#/components/FeeRow.js';
import type { TransferValidation } from '#/helpers/transfer/validation.js';

const PERCENTAGES = [25, 50, 75] as const;

/**
 * Footer of the unified Transfer page: percentage quick amounts over the From
 * balance, the centered execution-fee note and the validation-driven CTA
 * (Figma 2290:3870). Reads the ui-v2 tokens — mount inside a `.ui-v2` scope.
 */
export const TransferSubmitBar = memo(function TransferSubmitBar({
    minUsd,
    validation,
    fee,
    isPending,
    onPickPercentage,
    onSubmit,
}: {
    minUsd: number;
    validation: TransferValidation;
    fee: FeeValue;
    isPending: boolean;
    onPickPercentage: (rate: number) => void;
    onSubmit: () => void;
}) {
    const buttonLabel: ReactNode =
        validation === 'destination-required' ? (
            <Trans>Choose Account</Trans>
        ) : validation === 'below-minimum' ? (
            <Trans>Minimum ${minUsd.toFixed(2)}</Trans>
        ) : validation === 'insufficient-balance' ? (
            <Trans>Insufficient Balance</Trans>
        ) : validation === 'route-unavailable' ? (
            <Trans>Not supported route</Trans>
        ) : (
            <Trans>Transfer</Trans>
        );

    return (
        <div className="flex flex-col gap-4">
            <FeeRow value={fee} centered />
            <div className="flex items-center justify-between gap-3">
                {PERCENTAGES.map((percentage) => (
                    <button
                        key={percentage}
                        type="button"
                        className={classNames(
                            'h-11 flex-1 rounded-full bg-ui-v2-surface-base text-[15px] font-semibold text-ui-v2-text-primary',
                            'duration-75 active:scale-95 active:bg-ui-v2-surface-elevated',
                        )}
                        onClick={() => onPickPercentage(percentage / 100)}
                    >
                        {percentage}%
                    </button>
                ))}
                <button
                    type="button"
                    className="h-11 flex-1 rounded-full bg-ui-v2-surface-base text-[15px] font-semibold text-ui-v2-text-primary duration-75 active:scale-95 active:bg-ui-v2-surface-elevated"
                    onClick={() => onPickPercentage(1)}
                >
                    <Trans>Max</Trans>
                </button>
            </div>
            <Button
                variant="primary"
                size="lg"
                className="h-12 w-full rounded-full"
                disabled={validation !== null || isPending}
                loading={isPending}
                onClick={onSubmit}
            >
                {buttonLabel}
            </Button>
        </div>
    );
});
