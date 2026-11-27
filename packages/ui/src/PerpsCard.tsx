'use client';

import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { CardSurface } from '@dimensiondev/ui/CardSurface';
import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';
import { cn } from '@dimensiondev/utils/cn';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { Trans } from '@lingui/react/macro';
import { type HTMLAttributes, memo, useEffect, useState } from 'react';

import {
    CLIENT_CARD_SHELL,
    ClientCardBadge,
    ClientCardError,
    ClientCardFigure,
    ClientCardHeader,
    ClientCardHeaderSkeleton,
    ClientCardStat,
    ClientCardStats,
    ClientCardStatsSkeleton,
} from '#/ClientCard.js';
import type { PerpsCardData, PerpsCardTarget } from '#/perpsCardData.js';
import { fetchPerpsCard } from '#/perpsCardFetch.js';
import { PerpsCoinIcon } from '#/PerpsCoinIcon.js';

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
    /** Shows Long / Short buttons that hand the market and side to the host's order form. */
    onTrade?: (coin: string, direction: 'buy' | 'sell') => void;
}

function formatFunding(percent: number) {
    return `${percent > 0 ? '+' : ''}${percent.toFixed(4)}%`;
}

export const PerpsCard = memo(function PerpsCard({
    target,
    data: dataProp,
    pending: pendingProp = false,
    error: errorProp = false,
    onTrade,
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

    const shellClass = cn(CLIENT_CARD_SHELL, className);

    if (pending) {
        return (
            <CardSurface {...rest} pending className={shellClass}>
                <ClientCardHeaderSkeleton />
                <span className="bg-bg mt-3 block h-7 w-28 rounded" />
                <ClientCardStatsSkeleton count={3} />
            </CardSurface>
        );
    }

    if (error || !data) {
        return (
            <CardSurface {...rest} className={shellClass}>
                <ClientCardError
                    message={<Trans>Failed to load this market</Trans>}
                    onRetry={shouldFetch ? () => setReloadKey((key) => key + 1) : undefined}
                />
            </CardSurface>
        );
    }

    const isUp = data.changePercent24h !== undefined ? data.changePercent24h >= 0 : undefined;
    const price = data.markPriceUsd !== undefined ? (formatPrice(data.markPriceUsd) ?? '-') : '-';

    return (
        <CardSurface {...rest} href={data.href} className={shellClass}>
            <ClientCardHeader
                media={<PerpsCoinIcon coin={data.coin} name={data.name} size={40} />}
                title={`${data.name}-USDC`}
                subtitle={data.dex}
                trailing={data.maxLeverage ? <ClientCardBadge>{data.maxLeverage}x</ClientCardBadge> : null}
            />

            <div className="mt-3 flex items-center gap-2">
                <ClientCardFigure>
                    $<ShrankPrice shrank={price} />
                </ClientCardFigure>
                {isUp === undefined ? null : (
                    <span className={cn('flex items-center text-sm font-medium', isUp ? 'text-success' : 'text-fail')}>
                        <ChevronUpIcon width={16} height={16} className={isUp ? undefined : 'rotate-180'} />
                        {Math.abs(data.changePercent24h ?? 0).toFixed(2)}%
                    </span>
                )}
            </div>

            {data.fundingPercent !== undefined ||
            data.openInterestUsd !== undefined ||
            data.volume24hUsd !== undefined ? (
                <ClientCardStats>
                    {data.fundingPercent !== undefined ? (
                        <ClientCardStat
                            label={<Trans>Funding (1h)</Trans>}
                            value={formatFunding(data.fundingPercent)}
                            tone={data.fundingPercent < 0 ? 'down' : data.fundingPercent > 0 ? 'up' : undefined}
                        />
                    ) : null}
                    {data.openInterestUsd !== undefined ? (
                        <ClientCardStat
                            label={<Trans>Open Interest</Trans>}
                            value={formatMarketCap(data.openInterestUsd, 2, '$')}
                        />
                    ) : null}
                    {data.volume24hUsd !== undefined ? (
                        <ClientCardStat
                            label={<Trans>24h Vol</Trans>}
                            value={formatMarketCap(data.volume24hUsd, 2, '$')}
                        />
                    ) : null}
                </ClientCardStats>
            ) : null}

            {onTrade ? (
                <div className="mt-3 flex gap-2">
                    {(['buy', 'sell'] as const).map((direction) => (
                        <button
                            key={direction}
                            type="button"
                            className={cn(
                                'h-9 flex-1 rounded-full text-sm font-bold text-white',
                                direction === 'buy' ? 'bg-success' : 'bg-fail',
                            )}
                            onClick={(event) => {
                                // The card itself is a link to the market page.
                                event.preventDefault();
                                event.stopPropagation();
                                onTrade(data.coin, direction);
                            }}
                        >
                            {direction === 'buy' ? <Trans>Long</Trans> : <Trans>Short</Trans>}
                        </button>
                    ))}
                </div>
            ) : null}
        </CardSurface>
    );
});
