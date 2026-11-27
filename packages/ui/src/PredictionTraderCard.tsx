'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { CardSurface } from '@dimensiondev/ui/CardSurface';
import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { Trans } from '@lingui/react/macro';
import { type HTMLAttributes, memo, useEffect, useState } from 'react';

import {
    CLIENT_CARD_SHELL,
    ClientCardError,
    ClientCardHeader,
    ClientCardHeaderSkeleton,
    ClientCardStat,
    ClientCardStats,
    ClientCardStatsSkeleton,
} from '#/ClientCard.js';
import type { PredictionTraderCardData, PredictionTraderTarget } from '#/predictionTraderData.js';
import { fetchPredictionTrader } from '#/predictionTraderFetch.js';

export type { PredictionTraderCardData, PredictionTraderTarget } from '#/predictionTraderData.js';
export { parsePredictionTraderPayload } from '#/predictionTraderData.js';
export { fetchPredictionTrader } from '#/predictionTraderFetch.js';

export interface PredictionTraderCardProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    target: PredictionTraderTarget;
    /** Skip the fetch and render this data directly (demos, tests). */
    data?: PredictionTraderCardData;
    /** Force the skeleton. */
    pending?: boolean;
    /** Force the error state. */
    error?: boolean;
}

const PLATFORM_ENUM: Record<PredictionTraderCardData['platform'], PredictionPlatform> = {
    polymarket: PredictionPlatform.Polymarket,
    opinion: PredictionPlatform.Opinion,
};

function signedUsd(value: number): string {
    return `${value >= 0 ? '+' : '-'}${formatMarketCap(Math.abs(value), 1, '$')}`;
}

function signedPercent(rate: number): string {
    const pct = rate * 100;
    return `${pct >= 0 ? '+' : ''}${pct.toFixed(pct >= 10 || pct <= -10 ? 0 : 1)}%`;
}

function Avatar({ src, name }: { src?: string; name: string }) {
    const resource = useResourceFallback([src]);
    if (!src || resource.failed) {
        return (
            <span className="bg-bg text-second flex size-10 shrink-0 items-center justify-center rounded-full border text-sm font-semibold">
                {name.slice(0, 1).toUpperCase() || '?'}
            </span>
        );
    }
    return (
        // Trader avatars come from Polymarket / Firefly, not the Next image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={resource.src}
            alt=""
            className="bg-secondary size-10 shrink-0 rounded-full border object-cover"
            onError={resource.onError}
            onLoad={resource.onLoad}
        />
    );
}

export const PredictionTraderCard = memo(function PredictionTraderCard({
    target,
    data: dataProp,
    pending: pendingProp = false,
    error: errorProp = false,
    className,
    ...rest
}: PredictionTraderCardProps) {
    const shouldFetch = dataProp === undefined;
    const [reloadKey, setReloadKey] = useState(0);
    const [state, setState] = useState<{ pending: boolean; data?: PredictionTraderCardData; error: boolean }>({
        pending: shouldFetch,
        error: false,
    });

    const { platform, address } = target;

    useEffect(() => {
        if (!shouldFetch) return;
        const controller = new AbortController();
        setState({ pending: true, error: false });
        void fetchPredictionTrader({ platform, address }, controller.signal).then(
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
    }, [shouldFetch, reloadKey, platform, address]);

    const data = dataProp ?? state.data;
    const pending = pendingProp || (shouldFetch && state.pending);
    const error = errorProp || (shouldFetch && state.error);

    const shellClass = cn(CLIENT_CARD_SHELL, className);

    if (pending) {
        return (
            <CardSurface {...rest} pending className={shellClass}>
                <ClientCardHeaderSkeleton />
                <ClientCardStatsSkeleton count={3} />
            </CardSurface>
        );
    }

    if (error || !data) {
        return (
            <CardSurface {...rest} className={shellClass}>
                <ClientCardError
                    message={<Trans>Failed to load this trader</Trans>}
                    onRetry={shouldFetch ? () => setReloadKey((key) => key + 1) : undefined}
                />
            </CardSurface>
        );
    }

    const pnlTone = data.pnlUsd === undefined ? undefined : data.pnlUsd >= 0 ? 'up' : 'down';

    return (
        <CardSurface {...rest} href={data.href} className={shellClass}>
            <ClientCardHeader
                media={<Avatar src={data.avatar} name={data.name} />}
                title={data.name}
                subtitle={data.address}
                monoSubtitle
                trailing={
                    <PredictionPlatformIcon platform={PLATFORM_ENUM[data.platform]} size={16} className="shrink-0" />
                }
            />

            <ClientCardStats>
                {data.pnlUsd !== undefined ? (
                    <ClientCardStat label={<Trans>PnL</Trans>} value={signedUsd(data.pnlUsd)} tone={pnlTone} />
                ) : null}
                {data.pnlRate !== undefined ? (
                    <ClientCardStat
                        label={<Trans>Return</Trans>}
                        value={signedPercent(data.pnlRate)}
                        tone={data.pnlRate >= 0 ? 'up' : 'down'}
                    />
                ) : null}
                {data.winRatePercent !== undefined ? (
                    <ClientCardStat label={<Trans>Win rate</Trans>} value={`${Math.round(data.winRatePercent)}%`} />
                ) : null}
                {data.positionsTraded !== undefined ? (
                    <ClientCardStat label={<Trans>Traded</Trans>} value={String(data.positionsTraded)} />
                ) : null}
                {data.volumeUsd !== undefined ? (
                    <ClientCardStat label={<Trans>Volume</Trans>} value={formatMarketCap(data.volumeUsd, 1, '$')} />
                ) : null}
            </ClientCardStats>
        </CardSurface>
    );
});
