import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

/** 25/50/75/Max quick-amount buttons of the send amount page (Figma 2976:2893). */
export const QUICK_AMOUNT_RATES = [0.25, 0.5, 0.75, 1] as const;

/** The four equal pills under the fee rows, shared by the tokens and composite forms. */
export const SendQuickAmounts = memo(function SendQuickAmounts({
    isLoading,
    onPick,
}: {
    isLoading: boolean;
    onPick: (rate: number) => void;
}) {
    return (
        <div className="flex items-center justify-between gap-3">
            {QUICK_AMOUNT_RATES.map((rate) => (
                <ClickableButton
                    key={rate}
                    onClick={() => onPick(rate)}
                    loading={isLoading}
                    onlyLoading
                    type="button"
                    className="h-11 flex-1 rounded-full bg-ui-v2-surface-elevated text-medium font-semibold text-ui-v2-text-primary duration-75 active:scale-95"
                >
                    {rate === 1 ? <Trans>Max</Trans> : `${rate * 100}%`}
                </ClickableButton>
            ))}
        </div>
    );
});
