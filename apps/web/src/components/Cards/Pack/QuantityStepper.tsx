'use client';

import { GACHA_QUANTITY_STEPS, type GachaQuantity } from '@dimensiondev/renaiss/constants';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

interface QuantityStepperProps {
    value: GachaQuantity;
    onChange: (value: GachaQuantity) => void;
    disabled?: boolean;
    className?: string;
}

const STEP_BUTTON_CLASS =
    'flex size-6 items-center justify-center rounded bg-bg text-main outline-none enabled:hover:opacity-80 focus-visible:ring-2 focus-visible:ring-highlight disabled:cursor-not-allowed disabled:opacity-50';

/** Pull quantity stepper; the backend accepts only the `GACHA_QUANTITY_STEPS` values (1 → 5 → 10). */
export const QuantityStepper = memo(function QuantityStepper({
    value,
    onChange,
    disabled = false,
    className,
}: QuantityStepperProps) {
    const { t } = useLingui();
    const index = GACHA_QUANTITY_STEPS.indexOf(value);
    const previous = index > 0 ? GACHA_QUANTITY_STEPS[index - 1] : undefined;
    const next = index >= 0 && index < GACHA_QUANTITY_STEPS.length - 1 ? GACHA_QUANTITY_STEPS[index + 1] : undefined;

    return (
        <div
            role="group"
            aria-label={t`Pack quantity`}
            className={cn(
                'flex h-[54px] shrink-0 items-center gap-3 rounded-xl border border-line bg-primaryBottom px-3',
                className,
            )}
        >
            <button
                type="button"
                aria-label={t`Decrease quantity`}
                disabled={disabled || previous === undefined}
                className={STEP_BUTTON_CLASS}
                onClick={() => previous !== undefined && onChange(previous)}
            >
                <svg width={14} height={14} viewBox="0 0 14 14" fill="none" aria-hidden>
                    <path d="M3 7h8" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
                </svg>
            </button>
            <output aria-live="polite" className="min-w-[24px] text-center font-mono text-sm font-semibold text-main">
                {value}x
            </output>
            <button
                type="button"
                aria-label={t`Increase quantity`}
                disabled={disabled || next === undefined}
                className={STEP_BUTTON_CLASS}
                onClick={() => next !== undefined && onChange(next)}
            >
                <svg width={14} height={14} viewBox="0 0 14 14" fill="none" aria-hidden>
                    <path d="M3 7h8M7 3v8" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
                </svg>
            </button>
        </div>
    );
});
