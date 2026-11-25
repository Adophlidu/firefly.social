'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';

import { openPredictionPage } from '#/helpers/openPredictionPage.js';
import { formatOutcomePriceCents } from '#/helpers/prediction/predictionMarketDisplay.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

export const BUTTON_COLORS = {
    success: {
        bg: 'bg-successBg',
        text: 'text-success',
    },
    danger: {
        bg: 'bg-failBg',
        text: 'text-danger',
    },
} as const;

interface ActivityRateProps {
    activity: BetsActivity;
}

/** The buy buttons of an open market in a prediction activity, each with its current price. */
export function PredictionActivityRate({ activity }: ActivityRateProps) {
    const conditionOutcomes = activity.conditionOutcomes ?? EMPTY_LIST;
    const conditionOutcomePrices = activity.conditionOutcomePrices ?? EMPTY_LIST;
    const slug = activity.rawData?.slug;

    return (
        <div className="flex gap-2">
            {conditionOutcomes.slice(0, 2).map((outcome, index) => {
                const colors = index === 0 ? BUTTON_COLORS.success : BUTTON_COLORS.danger;
                return (
                    <ClickableButton
                        key={outcome}
                        className={cn(
                            'min-w-0 flex-1 overflow-hidden rounded-lg px-4 py-1.5 text-sm font-bold leading-6',
                            colors.bg,
                            colors.text,
                        )}
                        data-prevent-progress
                        onClick={() => {
                            if (slug) openPredictionPage(slug, { outcome: index });
                        }}
                    >
                        <span className="block truncate">
                            {outcome} {formatOutcomePriceCents(conditionOutcomePrices[index])}
                        </span>
                    </ClickableButton>
                );
            })}
        </div>
    );
}
