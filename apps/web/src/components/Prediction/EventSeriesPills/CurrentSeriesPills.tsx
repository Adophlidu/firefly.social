'use client';

import { ActiveTag } from '@dimensiondev/ui/ActiveTag';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { memo } from 'react';

import { Link } from '#/esm/Link.js';
import {
    formatCurrentPillTime,
    splitAmPmTime,
} from '#/helpers/prediction/polymarket/eventSeriesPills/formatSeriesPillTime.js';
import { toSeriesEventForPills } from '#/helpers/prediction/polymarket/eventSeriesPills/toSeriesEventForPills.js';
import { resolvePredictionEventUrl } from '#/helpers/resolvePredictionEventUrl.js';
import { capturePolymarketEventCryptoRecurrenceClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

// Every pill is outlined so it reads as a tab; the selected one is filled.
export function seriesPillClassName(isSelected: boolean) {
    return cn(
        'flex h-[30px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-bold',
        isSelected ? 'border-main bg-main text-primaryBottom' : 'border-secondaryLine text-main hover:bg-lightBg',
    );
}

interface CurrentSeriesPillsProps {
    events: BetsEventDataForUI[];
    eventSlug: string;
    shouldShowLive: (slug: string) => boolean;
}

export const CurrentSeriesPills = memo<CurrentSeriesPillsProps>(function CurrentSeriesPills({
    events,
    eventSlug,
    shouldShowLive,
}) {
    if (!events.length) return null;

    const relativeLabels = { todayLabel: t`Today`, tomorrowLabel: t`Tomorrow` };

    return (
        <>
            {events.map((event) => {
                const label = formatCurrentPillTime(toSeriesEventForPills(event), relativeLabels);
                const { main, period, suffix } = splitAmPmTime(label ?? '');
                const isSelected = event.slug === eventSlug;
                const isLive = shouldShowLive(event.slug ?? '');

                return (
                    <Link
                        key={event.id}
                        className={seriesPillClassName(isSelected)}
                        href={resolvePredictionEventUrl(event)}
                        aria-current={isSelected ? 'page' : undefined}
                        title={isLive ? t`Live` : undefined}
                        onClick={() => {
                            if (event.slug) capturePolymarketEventCryptoRecurrenceClick(event.slug, label ?? '');
                        }}
                    >
                        {isLive ? (
                            <>
                                <ActiveTag />
                                <span className="sr-only">{t`Live`}</span>
                            </>
                        ) : null}
                        <span>
                            {main}
                            {period ? <span className="text-[9px]"> {period}</span> : null}
                            {suffix}
                        </span>
                    </Link>
                );
            })}
        </>
    );
});
