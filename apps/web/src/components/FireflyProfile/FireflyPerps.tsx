'use client';

import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import { createPerpsClient } from '@dimensiondev/perps-core';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsFillsQueryOptions,
    perpsMarketsQueryOptions,
} from '@dimensiondev/perps-react';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { Trans } from '@lingui/react/macro';
import { useQueries, useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { memo, type ReactNode, useEffect, useMemo } from 'react';

import { STALE_TIMES } from '#/constants/query.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';

const MAX_FILLS = 50;

/** A read-only Hyperliquid client owned by the list; the profile page has no PerpsClientProvider. */
function useReadonlyPerpsClient() {
    const client = useMemo(() => createPerpsClient(), []);
    useEffect(() => () => void client.close(), [client]);
    return client;
}

function SignedUsd({ value }: { value: string | number }) {
    const num = Number(value) || 0;
    return (
        <span className={cn('font-mono text-xs', num < 0 ? 'text-danger' : 'text-success')}>
            {num < 0 ? '-' : '+'}${formatPrice(Math.abs(num))}
        </span>
    );
}

function Row({
    title,
    subtitle,
    value,
    detail,
}: {
    title: ReactNode;
    subtitle: ReactNode;
    value: ReactNode;
    detail: ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-bold text-main">{title}</span>
                <span className="truncate text-xs text-second">{subtitle}</span>
            </div>
            <div className="flex shrink-0 flex-col items-end">
                <span className="font-mono text-sm font-medium text-main">{value}</span>
                {detail}
            </div>
        </div>
    );
}

/** Open positions across every Hyperliquid dex. */
export const FireflyPerpsPositions = memo(function FireflyPerpsPositions() {
    const { evmAddress } = useFireflyProfile();
    const client = useReadonlyPerpsClient();
    const enabled = !!evmAddress && isValidAddressEthereum(evmAddress);
    const address = evmAddress as PerpsAddress;

    const markets = useQuery({ ...perpsMarketsQueryOptions(client), enabled, staleTime: STALE_TIMES.MINUTE_5 });
    const dexes = useMemo(() => getPerpsDexes(markets.data), [markets.data]);
    const accounts = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsAccountQueryOptions(client, address, dex),
            enabled,
            staleTime: STALE_TIMES.MINUTE_1,
        })),
    });
    const positions = accounts
        .flatMap((query) => query.data?.assetPositions ?? [])
        .map(({ position }) => position)
        .filter((position) => Number(position.szi) !== 0);

    if (enabled && (markets.isLoading || accounts.some((query) => query.isLoading))) return <Loading />;
    if (!positions.length) return <NoResultsFallback size="md" message={<Trans>No open positions</Trans>} />;

    return (
        <div className="flex flex-col divide-y divide-line px-6">
            {positions.map((position) => {
                const isLong = Number(position.szi) > 0;
                const leverage = position.leverage.value;
                return (
                    <Row
                        key={position.coin}
                        title={position.coin}
                        subtitle={
                            <span className={isLong ? 'text-success' : 'text-danger'}>
                                {isLong ? <Trans>{leverage}x Long</Trans> : <Trans>{leverage}x Short</Trans>}
                                <span className="text-second">
                                    {' · '}
                                    {Math.abs(Number(position.szi))} @ {formatPrice(position.entryPx)}
                                </span>
                            </span>
                        }
                        value={`$${formatPrice(position.positionValue)}`}
                        detail={<SignedUsd value={position.unrealizedPnl} />}
                    />
                );
            })}
        </div>
    );
});

/** Most recent fills (opens, closes) of the account. */
export const FireflyPerpsFills = memo(function FireflyPerpsFills() {
    const { evmAddress } = useFireflyProfile();
    const client = useReadonlyPerpsClient();
    const enabled = !!evmAddress && isValidAddressEthereum(evmAddress);

    const { data, isLoading } = useQuery({
        ...perpsFillsQueryOptions(client, evmAddress as PerpsAddress),
        enabled,
        staleTime: STALE_TIMES.MINUTE_1,
    });
    const fills = useMemo(
        () =>
            (data ?? [])
                .slice()
                .sort((a, b) => b.time - a.time)
                .slice(0, MAX_FILLS),
        [data],
    );

    if (enabled && isLoading) return <Loading />;
    if (!fills.length) return <NoResultsFallback size="md" message={<Trans>No trades yet</Trans>} />;

    return (
        <div className="flex flex-col divide-y divide-line px-6">
            {fills.map((fill) => (
                <Row
                    key={`${fill.tid}-${fill.oid}`}
                    title={
                        <>
                            {fill.coin} <span className="font-normal text-second">{fill.dir}</span>
                        </>
                    }
                    subtitle={dayjs(fill.time).format('YYYY-MM-DD HH:mm')}
                    value={`${fill.sz} @ ${formatPrice(fill.px)}`}
                    detail={Number(fill.closedPnl) ? <SignedUsd value={fill.closedPnl} /> : null}
                />
            ))}
        </div>
    );
});
