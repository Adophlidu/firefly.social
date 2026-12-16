'use client';

import { Source } from '@dimensiondev/enums';
import { formatPerpsPercent } from '@dimensiondev/perps-core/utils';
import type { PerpsAddress } from '@dimensiondev/perps-react';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { Badge } from '@dimensiondev/ui/Badge';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { cn } from '@dimensiondev/utils/cn';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useQueryState } from 'nuqs';
import { parseAsStringEnum } from 'nuqs/server';
import { memo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import { DetailHeader } from '#/components/DetailHeader.js';
import { PerpsPositionsList } from '#/components/FireflyProfile/FireflyPerps.js';
import { formatPerpsAccountBalance } from '#/components/Perps/formatPerpsAccountBalance.js';
import {
    type PerpsOpenOrder,
    usePerpsOpenOrders,
    usePerpsOpenPositions,
    useReadonlyPerpsClient,
} from '#/components/Perps/hooks/usePerpsOpenPositions.js';
import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import { fetchPerpsLeaderboard, PERPS_LEADERBOARD_STALE_MS } from '#/components/Perps/perpsLeaderboardQuery.js';
import { formatPerpsMarketUsd, formatPerpsPnlUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { PerpsPnlChart } from '#/components/Perps/PerpsPnlChart.js';
import {
    PerpsOpenOrdersList,
    RecentTradeRow,
    resolvePerpsSignClassName,
} from '#/components/Perps/PerpsProfileActivity.js';
import { toPerpsTraderOverlayPath } from '#/components/Perps/perpsTraderOverlay.js';
import { useHyperliquidProfileAccount } from '#/components/Perps/useHyperliquidProfileAccount.js';
import { ProfileSourceIcon } from '#/components/ProfileSourceIcon.js';
import { IS_APPLE, IS_SAFARI } from '#/constants/browser.js';
import { STALE_TIMES } from '#/constants/query.js';
import { Link } from '#/esm/Link.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { isSocialSource } from '#/helpers/isSource.js';
import {
    computePerpsExposure,
    type PerpsDirectionBias,
    type PerpsExposure,
} from '#/helpers/perps/computePerpsExposure.js';
import {
    computePerpsTradingTraits,
    groupPerpsFillsByOrder,
    type PerpsRecentTrade,
    type PerpsTradingTraits,
} from '#/helpers/perps/computePerpsTradingTraits.js';
import { findPerpsLeaderboardRank } from '#/helpers/perps/findPerpsLeaderboardRank.js';
import { resolveProfileUrl } from '#/helpers/resolveProfileUrl.js';
import { useEnsName } from '#/hooks/useEnsName.js';
import { useWalletSocialIdentity } from '#/hooks/useWalletSocialIdentity.js';

// Hyperliquid returns the latest 2000 fills; grouped by order this is a page of recent history.
const RECENT_TRADES = 50;

const dateFormatter = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
// Segments of the most-traded bar, largest first; the rest of the volume is the track.
const BAR_SUCCESS = 'rgb(var(--color-success))';
const BAR_FAIL = 'rgb(var(--color-fail))';
const BAR_HIGHLIGHT = 'rgb(var(--color-highlight))';
const TOP_COIN_COLORS = [1, 0.75, 0.5, 0.35, 0.2].map((alpha) => `rgb(var(--color-highlight) / ${alpha})`);

function topCoinColor(index: number) {
    return TOP_COIN_COLORS[index] ?? TOP_COIN_COLORS[TOP_COIN_COLORS.length - 1];
}

interface StatProps {
    label: ReactNode;
    note?: ReactNode;
    className?: string;
    children: ReactNode;
}

function Stat({ label, note, className, children }: StatProps) {
    return (
        <div
            className={cn(
                'flex min-h-[100px] min-w-0 flex-col justify-between gap-1 rounded-xl bg-primaryBottom p-3',
                className,
            )}
        >
            <div className="flex min-w-0 flex-col gap-1">
                <dt className="truncate text-xs leading-4 text-second">{label}</dt>
                <dd className="truncate text-lg font-bold tabular-nums leading-6 text-main">{children}</dd>
            </div>
            {note ? <dd className="text-xs leading-4 text-second">{note}</dd> : null}
        </div>
    );
}

/**
 * A thin bar split into colored shares, the rest of it the track. Drawn as one hard-stop gradient:
 * separate colored blocks anti-alias differently at a fractional offset and look misaligned.
 */
function ShareBar({ segments }: { segments: Array<{ share: number; color: string }> }) {
    let start = 0;
    const stops = segments.map(({ share, color }) => {
        const end = Math.min(start + Math.max(share, 0) * 100, 100);
        const stop = `${color} ${start}% ${end}%`;
        start = end;
        return stop;
    });
    return (
        <div
            aria-hidden
            className="h-1.5 w-full rounded-full bg-line"
            style={{ backgroundImage: `linear-gradient(to right, ${stops.join(', ')}, transparent ${start}%)` }}
        />
    );
}

function SectionTitle({ children }: { children: ReactNode }) {
    return <h2 className="text-[15px] font-bold leading-5 text-main">{children}</h2>;
}

const TraitsCard = memo(function TraitsCard({ address, traits }: { address: string; traits: PerpsTradingTraits }) {
    const { winRate, realizedPnl, closedTrades, recentResults, topCoins, fills, since } = traits;
    const pnl = formatPerpsPnlUsd(realizedPnl);
    const date = since === undefined ? undefined : dateFormatter.format(since);
    return (
        <section className="flex flex-col gap-3 rounded-2xl bg-bg p-3 md:p-4">
            <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-1">
                <SectionTitle>
                    <Trans>Trading Stats</Trans>
                </SectionTitle>
                {date === undefined ? null : (
                    <p className="text-xs leading-4 text-third">
                        <Trans>
                            Last {fills} fills since {date}
                        </Trans>
                    </p>
                )}
            </header>
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex min-h-[76px] min-w-0 flex-col justify-between gap-1.5 rounded-xl bg-primaryBottom p-3">
                    <dt className="truncate text-xs leading-4 text-second">
                        <Trans>Win Rate</Trans>
                    </dt>
                    <dd className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2">
                        <span className="truncate text-lg font-bold tabular-nums leading-6 text-main">
                            {winRate === undefined ? '--' : formatPerpsPercent(winRate * 100)}
                        </span>
                        {closedTrades ? (
                            <span className="shrink-0 text-xs leading-4 text-second">
                                <Trans>{closedTrades} closed trades</Trans>
                            </span>
                        ) : null}
                    </dd>
                    {winRate === undefined || !recentResults.length ? null : (
                        // One block per recent closing order, oldest on the left: green won, red lost.
                        <dd
                            className="flex gap-0.5"
                            title={t`Latest ${recentResults.length} closed trades, oldest first`}
                        >
                            {recentResults.map((won, index) => (
                                <span
                                    key={index}
                                    className={cn('h-1.5 min-w-0 flex-1 rounded-full', won ? 'bg-success' : 'bg-fail')}
                                />
                            ))}
                        </dd>
                    )}
                </div>
                <div className="flex min-h-[76px] min-w-0 flex-col justify-between gap-1.5 rounded-xl bg-primaryBottom p-3">
                    <dt className="truncate text-xs leading-4 text-second">
                        <Trans>Realized PnL</Trans>
                    </dt>
                    <dd className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2">
                        <span
                            className={cn(
                                'truncate text-lg font-bold tabular-nums leading-6',
                                resolvePerpsSignClassName(realizedPnl),
                            )}
                            title={pnl.exact}
                        >
                            {pnl.display}
                        </span>
                        <span className="shrink-0 text-xs leading-4 text-second">
                            <Trans>After fees</Trans>
                        </span>
                    </dd>
                </div>
            </dl>
            {topCoins.length ? (
                <div className="flex flex-col gap-2 rounded-xl bg-primaryBottom p-3">
                    <span className="flex justify-between text-xs leading-4 text-second">
                        <span>
                            <Trans>Most Traded</Trans>
                        </span>
                        <span>
                            <Trans>Realized PnL</Trans>
                        </span>
                    </span>
                    <ShareBar segments={topCoins.map(({ share }, index) => ({ share, color: topCoinColor(index) }))} />
                    <ul className="flex flex-col gap-1.5 text-sm leading-5">
                        {topCoins.map(({ coin, share, realizedPnl: coinPnl }, index) => {
                            const name = toPerpsCoinDisplayName(coin);
                            const coinPnlText = formatPerpsPnlUsd(coinPnl);
                            return (
                                <li key={coin} className="flex items-center gap-3">
                                    {/* Opens the market with this trader's buys and sells drawn on the chart. */}
                                    <Link
                                        href={toPerpsTraderOverlayPath(coin, address)}
                                        title={t`View trades on chart`}
                                        className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg outline-none hover:underline focus-visible:ring-2 focus-visible:ring-highlight"
                                    >
                                        <span
                                            aria-hidden
                                            className="size-2 shrink-0 rounded-full"
                                            style={{ backgroundColor: topCoinColor(index) }}
                                        />
                                        <PerpsCoinIcon aria-hidden coin={coin} name={name} size={16} />
                                        <span className="truncate font-bold text-main">{name}</span>
                                        <span className="shrink-0 tabular-nums text-second">
                                            {Math.round(share * 100)}%
                                        </span>
                                    </Link>
                                    <span
                                        className={cn('shrink-0 tabular-nums', resolvePerpsSignClassName(coinPnl))}
                                        title={coinPnlText.exact}
                                    >
                                        {coinPnlText.display}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            ) : null}
        </section>
    );
});

enum PerpsProfileTab {
    Positions = 'positions',
    Orders = 'orders',
    Trades = 'trades',
}

const PERPS_PROFILE_TABS = Object.values(PerpsProfileTab);

function usePerpsProfileTab() {
    return useQueryState<PerpsProfileTab>(
        'tab',
        parseAsStringEnum(PERPS_PROFILE_TABS).withDefault(PerpsProfileTab.Positions),
    );
}

/** Where the name links: the linked Firefly or social profile, else the wallet profile. */
function resolveIdentityUrl(address: string, identity: ReturnType<typeof useWalletSocialIdentity>['data']) {
    if (identity?.source === Source.Firefly && identity.profileId) {
        return getProfileUrl({ source: Source.Firefly, profileId: identity.profileId });
    }
    if (isSocialSource(identity?.source) && identity.handle) return resolveProfileUrl(identity.source, identity.handle);
    return getProfileUrl({ source: Source.Wallet, profileId: address });
}

/** The same identity row as the Polymarket profile page: linked profile's avatar and name, then the address. */
/** Who the trader is: the linked profile, then the Hyperliquid display name, then the ENS name, then the address. */
function usePerpsTraderIdentity(address: string) {
    const { data: identity } = useWalletSocialIdentity(address);
    const { data: ensName } = useEnsName(address);
    const { data: leaderboard } = useQuery({
        queryKey: ['perps', 'leaderboard'],
        queryFn: fetchPerpsLeaderboard,
        staleTime: PERPS_LEADERBOARD_STALE_MS,
    });
    const placement = useMemo(() => findPerpsLeaderboardRank(leaderboard, address), [leaderboard, address]);
    return {
        identity,
        placement,
        name: identity?.name || placement.displayName || ensName || formatAddressEthereum(address, 4),
        avatar: identity?.avatar || getStampAvatarByProfileId(Source.Wallet, address),
    };
}

const PerpsProfileIdentity = memo(function PerpsProfileIdentity({ address }: { address: string }) {
    const { identity, placement, name, avatar } = usePerpsTraderIdentity(address);
    const profileUrl = resolveIdentityUrl(address, identity);
    return (
        <div className="flex items-center gap-4 px-4 pt-3">
            <Link href={profileUrl} className="relative shrink-0" aria-hidden tabIndex={-1}>
                <Avatar src={avatar} alt="" size={40} className="size-10 rounded-full border border-highlight" />
                {isSocialSource(identity?.source) ? (
                    <ProfileSourceIcon
                        source={identity.source}
                        size={16}
                        className="absolute -bottom-1 -right-2 z-10 size-4 rounded-full border border-white"
                    />
                ) : null}
            </Link>
            <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-2">
                    <Link
                        href={profileUrl}
                        className="block truncate whitespace-nowrap text-lg font-semibold text-main"
                    >
                        {name}
                    </Link>
                    {placement.rank ? (
                        <Badge tone="highlight" title={t`Hyperliquid PnL leaderboard`}>
                            <Trans>#{placement.rank} Leaderboard</Trans>
                        </Badge>
                    ) : null}
                </div>
                <div className="flex items-center text-small font-medium text-second">
                    {formatAddressEthereum(address, 4, 2)}
                    <CopyTextButton className="ml-2 text-second" text={address} />
                </div>
            </div>
        </div>
    );
});

const PerpsAccountOverview = memo(function PerpsAccountOverview({ address }: { address: string }) {
    const { accountValue, unrealizedPnl, isLoading } = useHyperliquidProfileAccount(address);
    const pnl = formatPerpsPnlUsd(unrealizedPnl.toFixed());
    return (
        <dl className="grid grid-cols-2 gap-3 px-1">
            <div className="flex min-w-0 flex-col gap-1">
                <dt className="text-xs leading-4 text-second">
                    <Trans>Account Value</Trans>
                </dt>
                <dd className="truncate text-xl font-bold tabular-nums leading-7 text-main">
                    {isLoading ? '--' : removeTrailingZeros(formatPerpsAccountBalance(accountValue))}
                </dd>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
                <dt className="text-xs leading-4 text-second">
                    <Trans>Unrealized PnL</Trans>
                </dt>
                <dd
                    className={cn(
                        'truncate text-xl font-bold tabular-nums leading-7',
                        isLoading ? 'text-main' : resolvePerpsSignClassName(unrealizedPnl.toNumber()),
                    )}
                    title={pnl.exact}
                >
                    {isLoading ? '--' : pnl.display}
                </dd>
            </div>
        </dl>
    );
});

function DirectionLabel({ bias }: { bias: PerpsDirectionBias }) {
    switch (bias) {
        case 'very-bullish':
            return <Trans>Very bullish</Trans>;
        case 'bullish':
            return <Trans>Bullish</Trans>;
        case 'neutral':
            return <Trans>Neutral</Trans>;
        case 'bearish':
            return <Trans>Bearish</Trans>;
        case 'very-bearish':
            return <Trans>Very bearish</Trans>;
        default:
            safeUnreachable(bias);
            return null;
    }
}

/** Where the account stands right now: leverage, margin tied up and which way the open positions lean. */
const ExposureCard = memo(function ExposureCard({ exposure }: { exposure: PerpsExposure }) {
    const { leverage, marginUsage, freeMargin, longShare, bias, longNotional, shortNotional } = exposure;
    return (
        // Two columns on a phone, Direction taking the full row: its label does not fit a third of it.
        <dl className="grid grid-cols-2 gap-2 md:grid-cols-3">
            <Stat
                label={<Trans>Leverage</Trans>}
                note={<Trans>{formatPerpsMarketUsd(longNotional + shortNotional).display} notional</Trans>}
            >
                {leverage === undefined ? '--' : `${leverage.toFixed(1)}x`}
            </Stat>
            <Stat
                label={<Trans>Margin Usage</Trans>}
                note={
                    freeMargin === undefined ? undefined : (
                        <Trans>{formatPerpsMarketUsd(freeMargin).display} free</Trans>
                    )
                }
            >
                {marginUsage === undefined ? '--' : formatPerpsPercent(marginUsage * 100)}
                {marginUsage === undefined ? null : (
                    <span className="mt-1.5 block">
                        <ShareBar
                            segments={[
                                {
                                    share: Math.min(marginUsage, 1),
                                    color: marginUsage >= 0.8 ? BAR_FAIL : BAR_HIGHLIGHT,
                                },
                            ]}
                        />
                    </span>
                )}
            </Stat>
            <Stat
                className="col-span-2 md:col-span-1"
                label={<Trans>Direction</Trans>}
                note={
                    <span className="flex items-center justify-between gap-2 tabular-nums">
                        <span>{formatPerpsMarketUsd(longNotional).display}</span>
                        <span>{formatPerpsMarketUsd(shortNotional).display}</span>
                    </span>
                }
            >
                {bias === undefined || longShare === undefined ? (
                    '--'
                ) : (
                    <>
                        <span className={longShare > 0.5 ? 'text-success' : longShare < 0.5 ? 'text-fail' : undefined}>
                            <DirectionLabel bias={bias} />
                        </span>
                        <span className="mt-1.5 block">
                            <ShareBar
                                segments={[
                                    { share: longShare, color: BAR_SUCCESS },
                                    { share: 1 - longShare, color: BAR_FAIL },
                                ]}
                            />
                        </span>
                    </>
                )}
            </Stat>
        </dl>
    );
});

function PerpsProfileTabLabel({ tab, count }: { tab: PerpsProfileTab; count?: number }) {
    const suffix = count ? ` (${count})` : null;
    switch (tab) {
        case PerpsProfileTab.Positions:
            return (
                <>
                    <Trans>Positions</Trans>
                    {suffix}
                </>
            );
        case PerpsProfileTab.Orders:
            return (
                <>
                    <Trans>Open Orders</Trans>
                    {suffix}
                </>
            );
        case PerpsProfileTab.Trades:
            return <Trans>Trading History</Trans>;
        default:
            safeUnreachable(tab);
            return null;
    }
}

interface PerpsProfileTabContentProps {
    tab: PerpsProfileTab;
    isTradesLoading: boolean;
    address: string;
    orders: PerpsOpenOrder[];
    recentTrades: PerpsRecentTrade[];
}

function PerpsProfileTabContent({ tab, address, orders, recentTrades, isTradesLoading }: PerpsProfileTabContentProps) {
    const { name, avatar } = usePerpsTraderIdentity(address);
    switch (tab) {
        case PerpsProfileTab.Positions:
            return <PerpsPositionsList address={address} owner={{ displayName: name, avatarUrl: avatar }} />;
        case PerpsProfileTab.Orders:
            return <PerpsOpenOrdersList orders={orders} />;
        case PerpsProfileTab.Trades:
            if (isTradesLoading) return <Loading />;
            return recentTrades.length ? (
                <ul aria-label={t`Trading History`} className="divide-y divide-line">
                    {recentTrades.map((trade) => (
                        <RecentTradeRow key={trade.key} trade={trade} />
                    ))}
                </ul>
            ) : (
                <NoResultsFallback size="md" message={<Trans>No trades yet</Trans>} />
            );
        default:
            safeUnreachable(tab);
            return null;
    }
}

const PerpsProfileContent = memo(function PerpsProfileContent({ address }: { address: string }) {
    const client = useReadonlyPerpsClient();
    const [tab, setTab] = usePerpsProfileTab();
    const { positions, isLoading: isPositionsLoading } = usePerpsOpenPositions(address);
    const { orders } = usePerpsOpenOrders(address);
    const fillsQuery = useQuery({
        queryKey: ['perps', 'profile-fills', address.toLowerCase()],
        queryFn: ({ signal }) =>
            client.info.userFills({ user: address as PerpsAddress, aggregateByTime: true }, signal),
        staleTime: STALE_TIMES.MINUTE_1,
    });
    const fills = fillsQuery.data;
    const traits = useMemo(() => (fills ? computePerpsTradingTraits(fills) : undefined), [fills]);
    const recentTrades = useMemo(() => (fills ? groupPerpsFillsByOrder(fills, RECENT_TRADES) : []), [fills]);
    const { accountValue } = useHyperliquidProfileAccount(address);
    const exposure = useMemo(
        () => computePerpsExposure(positions, accountValue === undefined ? undefined : Number(accountValue)),
        [positions, accountValue],
    );

    // The fills take seconds for an active account; with open positions there is enough to show without them.
    if (isPositionsLoading || (!positions.length && fillsQuery.isLoading)) return <Loading />;
    if (!positions.length && fillsQuery.isError) {
        return (
            <NoResultsFallback
                size="md"
                message={
                    <span role="alert">
                        <Trans>Failed to load Hyperliquid data</Trans>
                    </span>
                }
            />
        );
    }
    if (!positions.length && !traits?.fills) {
        return <NoResultsFallback size="md" message={<Trans>No Hyperliquid activity</Trans>} />;
    }

    return (
        <>
            <div className="flex flex-col gap-3 p-4">
                <section className="flex flex-col gap-3 rounded-2xl bg-bg p-3 md:p-4">
                    <PerpsAccountOverview address={address} />
                    {positions.length ? <ExposureCard exposure={exposure} /> : null}
                </section>
                <PerpsPnlChart address={address} />
                {fillsQuery.isLoading ? (
                    <Skeleton className="h-[260px] w-full rounded-2xl" />
                ) : traits?.fills ? (
                    <TraitsCard address={address} traits={traits} />
                ) : null}
            </div>
            <UnderlineTabs
                sticky={false}
                className={cn(
                    'sticky z-30 md:top-[60px]',
                    IS_APPLE && IS_SAFARI
                        ? 'top-[calc(var(--mobile-header-offset,54px)-1px)]'
                        : 'top-[var(--mobile-header-offset,54px)]',
                )}
            >
                {PERPS_PROFILE_TABS.map((value) => (
                    <UnderlineTab key={value} active={tab === value} onClick={() => setTab(value)}>
                        <PerpsProfileTabLabel
                            tab={value}
                            count={
                                value === PerpsProfileTab.Positions
                                    ? positions.length
                                    : value === PerpsProfileTab.Orders
                                      ? orders.length
                                      : undefined
                            }
                        />
                    </UnderlineTab>
                ))}
            </UnderlineTabs>
            {/* min-h keeps the page tall enough while a panel loads, so the browser never clamps the scroll up. */}
            <div className="min-h-screen p-4">
                <PerpsProfileTabContent
                    tab={tab}
                    address={address}
                    orders={orders}
                    recentTrades={recentTrades}
                    isTradesLoading={fillsQuery.isLoading}
                />
            </div>
        </>
    );
});

/**
 * A Hyperliquid trader's page (`/perps/profile/:address`): account value, how the address
 * trades, what it holds now and what it did last. Everything is read from Hyperliquid's
 * public API, so it works for any address, signed in or not.
 */
export function PerpsProfilePage({ address }: { address: string }) {
    const { placement, name } = usePerpsTraderIdentity(address);
    const identityRef = useRef<HTMLDivElement>(null);
    const [showStickyTitle, setShowStickyTitle] = useState(false);

    useEffect(() => {
        const element = identityRef.current;
        if (!element || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                setShowStickyTitle(!entry.isIntersecting);
            },
            { rootMargin: '-60px 0px 0px 0px', threshold: 0 },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return (
        <div>
            <DetailHeader
                bordered={showStickyTitle}
                title={
                    showStickyTitle ? (
                        <span className="flex min-w-0 items-center gap-3">
                            <span className="truncate">{name}</span>
                            {placement.rank ? (
                                <Badge
                                    tone="highlight"
                                    className="shrink-0 font-medium"
                                    title={t`Hyperliquid PnL leaderboard`}
                                >
                                    <Trans>#{placement.rank} Leaderboard</Trans>
                                </Badge>
                            ) : null}
                        </span>
                    ) : undefined
                }
            />
            <div ref={identityRef}>
                <PerpsProfileIdentity address={address} />
            </div>
            <PerpsProfileContent address={address} />
        </div>
    );
}
