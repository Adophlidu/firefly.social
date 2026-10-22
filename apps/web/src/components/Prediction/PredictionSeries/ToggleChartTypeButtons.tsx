import { ChartLineIcon } from '@dimensiondev/icons/ChartLineIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { memo, use } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { CryptoIconButton } from '#/components/Prediction/PredictionSeries/CryptoIconButton.js';
import { PredictionChartType } from '#/constants/bets.js';
import { capturePolymarketEventChartChange } from '#/providers/telemetry/capturePolymarketEvent.js';

export const ToggleChartTypeButtons = memo(function ToggleChartTypeButtons() {
    const { chartType, event, setChartType } = use(PredictionContext);

    const crypto = event?.cryptoData?.name;
    const eventSlug = event?.slug;
    if (!crypto || event.markets.length !== 1) return null;

    return (
        <div className="flex shrink-0 items-center gap-1">
            <IconButton
                icon={ChartLineIcon}
                label={t`Probability chart`}
                size="sm"
                aria-pressed={chartType === PredictionChartType.RatioLine}
                className={cn(
                    'hover:bg-highlight/10 hover:text-highlight active:bg-highlight/10',
                    chartType === PredictionChartType.RatioLine ? 'bg-highlight/10 text-highlight' : 'text-second',
                )}
                onClick={() => {
                    if (eventSlug) capturePolymarketEventChartChange(eventSlug, 'change');
                    setChartType(PredictionChartType.RatioLine);
                }}
            />
            <CryptoIconButton
                crypto={crypto}
                selected={chartType === PredictionChartType.PriceLine}
                onClick={() => {
                    if (eventSlug) capturePolymarketEventChartChange(eventSlug, 'change');
                    setChartType(PredictionChartType.PriceLine);
                }}
            />
        </div>
    );
});
