'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { CaretUpIcon } from '@dimensiondev/icons/CaretUpIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { Trans } from '@lingui/react/macro';
import { type HTMLAttributes, memo, type ReactNode, useEffect, useState } from 'react';

import type { PerpsCardData, PerpsCardTarget } from '#/perpsCardData.js';
import { fetchPerpsCard } from '#/perpsCardFetch.js';

export type { PerpsCardData, PerpsCardTarget } from '#/perpsCardData.js';
export { parsePerpsCardPayload } from '#/perpsCardData.js';
export { fetchPerpsCard } from '#/perpsCardFetch.js';

export interface PerpsCardProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    target: PerpsCardTarget;
    /** Skip the fetch and render this data directly (demos, tests). */
    data?: PerpsCardData;
    /** Force the skeleton. */
    pending?: boolean;
    /** Force the error state. */
    error?: boolean;
}

function CoinIcon({ src, name }: { src: string; name: string }) {
    const resource = useResourceFallback([src]);
    const loading = !!resource.src && resource.loading;

    return (
        <span className="relative size-8 shrink-0">
            {!resource.failed && resource.src ? (
                // Coin icons come from Hyperliquid, not the Next image allowlist.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={resource.src}
                    alt={name}
                    className={classNames(
                        'bg-secondary size-full rounded-full border object-cover',
                        loading ? 'opacity-0' : null,
                    )}
                    onError={resource.onError}
                    onLoad={resource.onLoad}
                />
            ) : null}
            {loading ? (
                <span className="bg-bg absolute inset-0 animate-pulse rounded-full border" />
            ) : !resource.src || resource.failed ? (
                <span className="bg-main text-primaryBottom absolute inset-0 flex items-center justify-center rounded-full border text-sm font-semibold">
                    {name.slice(0, 1).toUpperCase() || '?'}
                </span>
            ) : null}
        </span>
    );
}

function Stat({ label, value, className }: { label: ReactNode; value: string; className?: string }) {
    return (
        <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-second truncate text-xs leading-4">{label}</span>
            <span className={classNames('text-main truncate text-sm font-medium leading-5', className)}>{value}</span>
        </div>
    );
}

function formatFunding(percent: number) {
    return `${percent > 0 ? '+' : ''}${percent.toFixed(4)}%`;
}

export const PerpsCard = memo(function PerpsCard({
    target,
    data: dataProp,
    pending: pendingProp = false,
    error: errorProp = false,
    className,
    ...rest
}: PerpsCardProps) {
    const shouldFetch = dataProp === undefined;
    const [reloadKey, setReloadKey] = useState(0);
    const [state, setState] = useState<{ pending: boolean; data?: PerpsCardData; error: boolean }>({
        pending: shouldFetch,
        error: false,
    });

    // Depend on the coin, not the object literal ClientToolCard rebuilds each render.
    const coin = target.coin;

    useEffect(() => {
        if (!shouldFetch) return;
        const controller = new AbortController();
        setState({ pending: true, error: false });
        void fetchPerpsCard({ coin }, controller.signal).then(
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
    }, [shouldFetch, reloadKey, coin]);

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
                    <span className="bg-bg size-8 shrink-0 rounded-full" />
                    <span className="bg-bg h-4 w-24 rounded" />
                </div>
                <span className="bg-bg mt-3 block h-7 w-28 rounded" />
                <div className="mt-3 flex gap-6">
                    <span className="bg-bg h-8 w-20 rounded" />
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

    const isUp = data.changePercent24h !== undefined ? data.changePercent24h >= 0 : undefined;
    const price = data.markPriceUsd !== undefined ? (formatPrice(data.markPriceUsd) ?? '-') : '-';

    return (
        <a
            {...rest}
            href={data.href}
            target="_blank"
            rel="noopener noreferrer"
            className={classNames(shellClass, 'hover:border-main transition-colors')}
        >
            <div className="flex items-center gap-2">
                <CoinIcon src={data.icon} name={data.name} />
                <div className="flex min-w-0 items-baseline gap-1.5">
                    <span className="text-main truncate text-base font-bold leading-5">{data.name}-USDC</span>
                    {data.dex ? <span className="text-second shrink-0 text-sm leading-5">{data.dex}</span> : null}
                </div>
                {data.maxLeverage ? (
                    <span className="text-second bg-bg ml-auto shrink-0 rounded-md px-1.5 py-0.5 text-xs leading-4">
                        {data.maxLeverage}x
                    </span>
                ) : null}
            </div>

            <div className="mt-3 flex items-center gap-2">
                <span className="text-main text-2xl font-bold leading-7">
                    $<ShrankPrice shrank={price} />
                </span>
                {isUp === undefined ? null : (
                    <span
                        className={classNames(
                            'flex items-center text-sm font-medium',
                            isUp ? 'text-success' : 'text-fail',
                        )}
                    >
                        <CaretUpIcon width={16} height={16} className={isUp ? undefined : 'rotate-180'} />
                        {Math.abs(data.changePercent24h ?? 0).toFixed(2)}%
                    </span>
                )}
            </div>

            {data.fundingPercent !== undefined ||
            data.openInterestUsd !== undefined ||
            data.volume24hUsd !== undefined ? (
                <div className="mt-3 flex gap-6">
                    {data.fundingPercent !== undefined ? (
                        <Stat
                            label={<Trans>Funding (1h)</Trans>}
                            value={formatFunding(data.fundingPercent)}
                            className={
                                data.fundingPercent < 0
                                    ? 'text-fail'
                                    : data.fundingPercent > 0
                                      ? 'text-success'
                                      : undefined
                            }
                        />
                    ) : null}
                    {data.openInterestUsd !== undefined ? (
                        <Stat
                            label={<Trans>Open Interest</Trans>}
                            value={formatMarketCap(data.openInterestUsd, 2, '$')}
                        />
                    ) : null}
                    {data.volume24hUsd !== undefined ? (
                        <Stat label={<Trans>24h Vol</Trans>} value={formatMarketCap(data.volume24hUsd, 2, '$')} />
                    ) : null}
                </div>
            ) : null}
        </a>
    );
});
