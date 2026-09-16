'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { Trans } from '@lingui/react/macro';
import { type HTMLAttributes, memo, type ReactNode, useEffect, useState } from 'react';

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

function Stat({ label, value, tone }: { label: ReactNode; value: string; tone?: 'up' | 'down' }) {
    return (
        <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-second truncate text-xs leading-4">{label}</span>
            <span
                className={classNames(
                    'truncate text-sm font-medium tabular-nums leading-5',
                    tone === 'up' ? 'text-success' : tone === 'down' ? 'text-fail' : 'text-main',
                )}
            >
                {value}
            </span>
        </div>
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

    const shellClass = classNames(
        'border-line bg-lightBg my-4 block w-full min-w-0 overflow-hidden rounded-2xl border p-3',
        className,
    );

    if (pending) {
        return (
            <div {...rest} className={classNames(shellClass, 'animate-pulse')}>
                <div className="flex items-center gap-2">
                    <span className="bg-bg size-10 shrink-0 rounded-full" />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <span className="bg-bg h-4 w-2/5 rounded" />
                        <span className="bg-bg h-3 w-1/3 rounded" />
                    </div>
                </div>
                <div className="mt-3 flex gap-6">
                    <span className="bg-bg h-8 w-20 rounded" />
                    <span className="bg-bg h-8 w-20 rounded" />
                </div>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div {...rest} className={shellClass}>
                <div className="text-second flex flex-col items-center justify-center gap-2 py-4 text-sm">
                    <Trans>Couldn’t load this trader</Trans>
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

    const pnlTone = data.pnlUsd === undefined ? undefined : data.pnlUsd >= 0 ? 'up' : 'down';

    return (
        <a
            {...rest}
            href={data.href}
            target="_blank"
            rel="noopener noreferrer"
            className={classNames(shellClass, 'hover:border-main transition-colors')}
        >
            <div className="flex items-center gap-2">
                <Avatar src={data.avatar} name={data.name} />
                <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-main truncate text-sm font-bold leading-5">{data.name}</span>
                    <span className="text-second truncate font-mono text-xs leading-4">{data.address}</span>
                </div>
                <PredictionPlatformIcon platform={PLATFORM_ENUM[data.platform]} size={14} className="shrink-0" />
            </div>

            <div className="mt-3 flex gap-6">
                {data.pnlUsd !== undefined ? (
                    <Stat label={<Trans>PnL</Trans>} value={signedUsd(data.pnlUsd)} tone={pnlTone} />
                ) : null}
                {data.pnlRate !== undefined ? (
                    <Stat
                        label={<Trans>Return</Trans>}
                        value={signedPercent(data.pnlRate)}
                        tone={data.pnlRate >= 0 ? 'up' : 'down'}
                    />
                ) : null}
                {data.winRatePercent !== undefined ? (
                    <Stat label={<Trans>Win rate</Trans>} value={`${Math.round(data.winRatePercent)}%`} />
                ) : null}
                {data.positionsTraded !== undefined ? (
                    <Stat label={<Trans>Traded</Trans>} value={String(data.positionsTraded)} />
                ) : null}
                {data.volumeUsd !== undefined ? (
                    <Stat label={<Trans>Volume</Trans>} value={formatMarketCap(data.volumeUsd, 1, '$')} />
                ) : null}
            </div>
        </a>
    );
});
