'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { type HTMLAttributes, memo, useEffect, useState } from 'react';

import type { PredictionEventCardData, PredictionEventTarget } from '#/predictionEventData.js';
import { fetchPredictionEvent } from '#/predictionEventFetch.js';

export type {
    PredictionEventCardData,
    PredictionEventTarget,
    PredictionOutcome,
} from '#/predictionEventData.js';
export { parsePredictionEventPayload } from '#/predictionEventData.js';
export { fetchPredictionEvent } from '#/predictionEventFetch.js';

export interface PredictionEventCardProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    target: PredictionEventTarget;
    /** Skip the fetch and render this data directly (demos, tests). */
    data?: PredictionEventCardData;
    /** Force the skeleton. */
    pending?: boolean;
    /** Force the error state. */
    error?: boolean;
}

const PLATFORM_ENUM: Record<PredictionEventCardData['platform'], PredictionPlatform> = {
    polymarket: PredictionPlatform.Polymarket,
    opinion: PredictionPlatform.Opinion,
};

function EventImage({ src, title }: { src?: string; title: string }) {
    const resource = useResourceFallback([src]);
    if (!src || resource.failed) {
        return (
            <span className="bg-bg text-second flex size-10 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold">
                {title.slice(0, 1).toUpperCase() || '?'}
            </span>
        );
    }
    return (
        // Prediction images come from Polymarket / Firefly, not the Next image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={resource.src}
            alt=""
            className="bg-secondary size-10 shrink-0 rounded-lg border object-cover"
            onError={resource.onError}
            onLoad={resource.onLoad}
        />
    );
}

function OutcomeRow({ label, percent }: { label: string; percent: number }) {
    const width = `${Math.round(percent)}%`;
    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
                <span className="text-main truncate text-sm leading-4">{label}</span>
                <span className="text-second shrink-0 text-sm leading-4 font-medium tabular-nums">
                    {Math.round(percent)}%
                </span>
            </div>
            <span className="bg-bg block h-1 overflow-hidden rounded-full">
                <span className="bg-main block h-full rounded-full" style={{ width }} />
            </span>
        </div>
    );
}

export const PredictionEventCard = memo(function PredictionEventCard({
    target,
    data: dataProp,
    pending: pendingProp = false,
    error: errorProp = false,
    className,
    ...rest
}: PredictionEventCardProps) {
    const shouldFetch = dataProp === undefined;
    const [reloadKey, setReloadKey] = useState(0);
    const [state, setState] = useState<{ pending: boolean; data?: PredictionEventCardData; error: boolean }>({
        pending: shouldFetch,
        error: false,
    });

    const { platform, id, multi } = target;

    useEffect(() => {
        if (!shouldFetch) return;
        const controller = new AbortController();
        setState({ pending: true, error: false });
        void fetchPredictionEvent({ platform, id, multi }, controller.signal).then(
            (next) => {
                setState({ pending: false, data: next ?? undefined, error: !next });
            },
            (fetchError: unknown) => {
                if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return;
                setState({ pending: false, error: true });
            },
        );
        return () => {
            controller.abort();
        };
    }, [shouldFetch, reloadKey, platform, id, multi]);

    const data = dataProp ?? state.data;
    const pending = pendingProp || (shouldFetch && state.pending);
    const error = errorProp || (shouldFetch && state.error);

    const shellClass = classNames(
        'border-line bg-lightBg my-4 block w-full min-w-0 overflow-hidden rounded-2xl border p-3',
        className,
    );

    if (pending) {
        return (
            <div {...rest} className={classNames(shellClass, 'animate-pulse')}>
                <div className="flex gap-2">
                    <span className="bg-bg size-10 shrink-0 rounded-lg" />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <span className="bg-bg h-4 w-3/4 rounded" />
                        <span className="bg-bg h-3 w-1/2 rounded" />
                    </div>
                </div>
                <div className="mt-3 flex flex-col gap-2">
                    <span className="bg-bg h-3 w-full rounded" />
                    <span className="bg-bg h-3 w-full rounded" />
                </div>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div {...rest} className={shellClass}>
                <div className="text-second flex flex-col items-center justify-center gap-2 py-4 text-sm">
                    <Trans>Couldn’t load this market</Trans>
                    {shouldFetch ? (
                        <ClickableButton
                            className="text-main border-line rounded-lg border px-3 py-1 text-sm font-bold"
                            onClick={() => setReloadKey((key) => key + 1)}
                        >
                            <Trans>Retry</Trans>
                        </ClickableButton>
                    ) : null}
                </div>
            </div>
        );
    }

    const endLabel = data.endDate ? dayjs(data.endDate).format('MMM D, YYYY') : undefined;
    const volumeLabel = data.volumeUsd !== undefined ? formatMarketCap(data.volumeUsd, 1, '$') : undefined;

    return (
        <a
            {...rest}
            href={data.href}
            target="_blank"
            rel="noopener noreferrer"
            className={classNames(shellClass, 'hover:border-main transition-colors')}
        >
            <div className="flex gap-2">
                <EventImage src={data.image} title={data.title} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-main line-clamp-2 text-sm leading-5 font-bold">{data.title}</span>
                    <div className="text-second flex items-center gap-1.5 text-xs leading-4">
                        <PredictionPlatformIcon platform={PLATFORM_ENUM[data.platform]} size={12} />
                        {data.closed ? (
                            <span className="text-fail font-medium">
                                <Trans>Resolved</Trans>
                            </span>
                        ) : endLabel ? (
                            <span>
                                <Trans>Ends {endLabel}</Trans>
                            </span>
                        ) : null}
                        {volumeLabel ? <span>· {volumeLabel} Vol</span> : null}
                    </div>
                </div>
            </div>

            {data.outcomes.length ? (
                <div className="mt-3 flex flex-col gap-2">
                    {data.outcomes.map((outcome, index) => (
                        <OutcomeRow key={`${outcome.label}:${index}`} label={outcome.label} percent={outcome.percent} />
                    ))}
                </div>
            ) : null}
        </a>
    );
});
