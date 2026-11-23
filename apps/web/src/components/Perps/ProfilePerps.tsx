'use client';

import { formatPerpsPercent, formatPerpsPnl } from '@dimensiondev/perps-core/utils';
import type { PerpsAddress } from '@dimensiondev/perps-react';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, type ReactNode, useMemo } from 'react';

import { PerpsPositionsList } from '#/components/FireflyProfile/FireflyPerps.js';
import {
    type PerpsOpenPosition,
    usePerpsOpenPositions,
    useReadonlyPerpsClient,
} from '#/components/Perps/hooks/usePerpsOpenPositions.js';
import { toPerpsCoinDisplayName, toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { STALE_TIMES } from '#/constants/query.js';
import { Link } from '#/esm/Link.js';
import {
    computePerpsTradingTraits,
    groupPerpsFillsByOrder,
    type PerpsRecentTrade,
    type PerpsTradingTraits,
} from '#/helpers/perps/computePerpsTradingTraits.js';

const RECENT_TRADES = 20;

const dateFormatter = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
});

function resolveSignClassName(value: number) {
    return value > 0 ? 'text-success' : value < 0 ? 'text-fail' : 'text-main';
}

/** Position value over the margin behind it, across the open positions. */
function computeAverageLeverage(positions: PerpsOpenPosition[]) {
    let value = 0;
    let margin = 0;
    for (const position of positions) {
        value += Number(position.positionValue);
        margin += Number(position.marginUsed);
    }
    return margin > 0 && Number.isFinite(value) ? value / margin : undefined;
}

function Stat({ label, note, children }: { label: ReactNode; note?: ReactNode; children: ReactNode }) {
    return (
        <div className="flex min-w-0 flex-col gap-1">
            <dt className="text-xs leading-4 text-second">{label}</dt>
            <dd className="truncate text-[15px] font-bold leading-5 text-main">{children}</dd>
            {note ? <dd className="truncate text-xs leading-4 text-second">{note}</dd> : null}
        </div>
    );
}

function SectionTitle({ children }: { children: ReactNode }) {
    return <h2 className="text-[15px] font-bold leading-5 text-main">{children}</h2>;
}

interface TraitsCardProps {
    traits: PerpsTradingTraits;
    averageLeverage: number | undefined;
}

const TraitsCard = memo(function TraitsCard({ traits, averageLeverage }: TraitsCardProps) {
    const { winRate, longShare, realizedPnl, closedTrades, topCoins, fills, since } = traits;
    const longPercent = longShare === undefined ? undefined : Math.round(longShare * 100);
    return (
        <section className="rounded-2xl bg-bg p-4">
            <dl className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-4">
                <Stat
                    label={<Trans>Win rate</Trans>}
                    note={winRate === undefined ? undefined : <Trans>{closedTrades} closed trades</Trans>}
                >
                    {winRate === undefined ? '--' : formatPerpsPercent(winRate * 100)}
                </Stat>
                <Stat label={<Trans>Realized PnL</Trans>}>
                    <span className={resolveSignClassName(realizedPnl)}>{formatPerpsPnl(realizedPnl)}</span>
                </Stat>
                <Stat label={<Trans>Long / Short</Trans>}>
                    {longPercent === undefined ? (
                        '--'
                    ) : (
                        <>
                            <span className="text-success">{longPercent}%</span>
                            {' / '}
                            <span className="text-fail">{100 - longPercent}%</span>
                        </>
                    )}
                </Stat>
                <Stat label={<Trans>Avg. leverage</Trans>}>
                    {averageLeverage === undefined ? '--' : `${averageLeverage.toFixed(1)}x`}
                </Stat>
            </dl>
            {topCoins.length ? (
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm leading-5">
                    <span className="text-xs text-second">
                        <Trans>Most traded</Trans>
                    </span>
                    {topCoins.map(({ coin, share }) => {
                        const name = toPerpsCoinDisplayName(coin);
                        return (
                            <Link
                                key={coin}
                                href={toPerpsMarketPath(coin)}
                                className="flex items-center gap-1 rounded-lg outline-none hover:underline focus-visible:ring-2 focus-visible:ring-highlight"
                            >
                                <PerpsCoinIcon aria-hidden coin={coin} name={name} size={16} />
                                <span className="font-bold text-main">{name}</span>
                                <span className="text-second">{Math.round(share * 100)}%</span>
                            </Link>
                        );
                    })}
                </div>
            ) : null}
            <p className="mt-3 text-xs leading-4 text-third">
                {since === undefined ? null : (
                    <Trans>
                        Based on the {fills} most recent fills since {dateFormatter.format(since)}. Leverage is that of
                        the open positions.
                    </Trans>
                )}{' '}
                <Trans>Data from Hyperliquid.</Trans>
            </p>
        </section>
    );
});

function FillDirectionLabel({ direction }: { direction: string }) {
    switch (direction) {
        case 'Open Long':
            return <Trans>Open Long</Trans>;
        case 'Close Long':
            return <Trans>Close Long</Trans>;
        case 'Open Short':
            return <Trans>Open Short</Trans>;
        case 'Close Short':
            return <Trans>Close Short</Trans>;
        default:
            return direction;
    }
}

const RecentTradeRow = memo(function RecentTradeRow({ trade }: { trade: PerpsRecentTrade }) {
    const name = toPerpsCoinDisplayName(trade.coin);
    return (
        <li className="flex items-center gap-3 py-2.5">
            <PerpsCoinIcon aria-hidden coin={trade.coin} name={name} size={32} />
            <div className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center gap-1.5 text-sm leading-5">
                    <Link href={toPerpsMarketPath(trade.coin)} className="font-bold text-main hover:underline">
                        {name}
                    </Link>
                    <span className={trade.side === 'B' ? 'text-success' : 'text-fail'}>
                        <FillDirectionLabel direction={trade.dir} />
                    </span>
                </span>
                <span className="text-xs leading-4 text-second">{dateTimeFormatter.format(trade.time)}</span>
            </div>
            <div className="flex shrink-0 flex-col items-end">
                <span className="text-sm leading-5 text-main">{formatPerpsMarketUsd(trade.value).display}</span>
                {/* Only a closing trade realizes anything; an opening one has no second line. */}
                {trade.closedPnl === null ? null : (
                    <span className="text-xs leading-4 text-second">
                        <Trans>PnL</Trans>{' '}
                        <span className={resolveSignClassName(trade.closedPnl)}>{formatPerpsPnl(trade.closedPnl)}</span>
                    </span>
                )}
            </div>
        </li>
    );
});

/**
 * The Perps tab of a wallet profile: how the address trades on Hyperliquid, what it holds
 * now and what it did last. Everything is read from Hyperliquid's public API, so it works
 * for any address, signed in or not.
 */
export const ProfilePerps = memo(function ProfilePerps({ address }: { address: string }) {
    const client = useReadonlyPerpsClient();
    const enabled = isValidAddressEthereum(address);
    const { positions, isLoading: isPositionsLoading } = usePerpsOpenPositions(address);
    const fillsQuery = useQuery({
        queryKey: ['perps', 'profile-fills', address.toLowerCase()],
        queryFn: ({ signal }) =>
            client.info.userFills({ user: address as PerpsAddress, aggregateByTime: true }, signal),
        enabled,
        staleTime: STALE_TIMES.MINUTE_1,
    });
    const fills = fillsQuery.data;
    const traits = useMemo(() => (fills ? computePerpsTradingTraits(fills) : undefined), [fills]);
    const recentTrades = useMemo(() => (fills ? groupPerpsFillsByOrder(fills, RECENT_TRADES) : []), [fills]);
    const averageLeverage = useMemo(() => computeAverageLeverage(positions), [positions]);

    if (!enabled) return <NoResultsFallback size="md" message={<Trans>No Hyperliquid activity</Trans>} />;
    if (fillsQuery.isLoading || isPositionsLoading) return <Loading />;
    if (fillsQuery.isError) {
        return (
            <NoResultsFallback
                size="md"
                message={
                    <span role="alert">
                        <Trans>Hyperliquid data is unavailable right now.</Trans>
                    </span>
                }
            />
        );
    }
    if (!traits?.fills && !positions.length) {
        return <NoResultsFallback size="md" message={<Trans>No Hyperliquid activity</Trans>} />;
    }

    return (
        <div className="flex flex-col gap-5 p-4">
            {traits?.fills ? <TraitsCard traits={traits} averageLeverage={averageLeverage} /> : null}
            <section className="flex flex-col gap-3">
                <SectionTitle>
                    <Trans>Open positions</Trans>
                </SectionTitle>
                <PerpsPositionsList address={address} />
            </section>
            {recentTrades.length ? (
                <section className="flex flex-col gap-1">
                    <SectionTitle>
                        <Trans>Recent trades</Trans>
                    </SectionTitle>
                    <ul aria-label={t`Recent trades`} className="divide-y divide-line">
                        {recentTrades.map((trade) => (
                            <RecentTradeRow key={trade.key} trade={trade} />
                        ))}
                    </ul>
                </section>
            ) : null}
        </div>
    );
});
