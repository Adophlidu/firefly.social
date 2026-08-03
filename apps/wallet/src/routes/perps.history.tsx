import type { PerpsClient } from '@dimensiondev/perps-core';
import { formatPerpsPnl, formatPerpsPrice, formatPerpsSize, formatPerpsUsd } from '@dimensiondev/perps-core/utils';
import { usePerpsClient, usePerpsMarkets } from '@dimensiondev/perps-react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import BigNumber from 'bignumber.js';
import { memo, useMemo, useState } from 'react';

import AccountDepositIcon from '@/assets/perps-history/deposit.svg';
import AccountWithdrawIcon from '@/assets/perps-history/withdraw.svg';
import BackIcon from '@/assets/perps-profile/back.svg';
import CoinArrowIcon from '@/assets/perps-profile/coin-arrow.svg';
import { NavigationBar } from '@/components/NavigationBar.js';
import { getPerpsNetClosedPnl } from '@/components/Perps/formatPerpsPresentation.js';
import { openPerpsMarketOnWeb } from '@/components/Perps/openPerpsMarketOnWeb.js';
import { toPerpsCoinDisplayName } from '@/components/Perps/perpsCoin.js';
import { TokenIcon } from '@/components/TokenIcon.js';
import { useCachedEvmAddress } from '@/hooks/useCachedWalletAddresses.js';
import { cn } from '@/lib/utils.js';

export const Route = createFileRoute('/perps/history')({ component: PerpsHistory });

type Fill = Awaited<ReturnType<PerpsClient['info']['userFills']>>[number];
type LedgerUpdate = Awaited<ReturnType<PerpsClient['info']['userNonFundingLedgerUpdates']>>[number];

const tradingDateFormatter = new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
    minute: '2-digit',
    month: '2-digit',
    second: '2-digit',
    year: 'numeric',
});

function formatTradingDate(time: number) {
    return tradingDateFormatter.format(new Date(time));
}

function formatRelativeTime(time: number) {
    const elapsedSeconds = Math.round((time - Date.now()) / 1_000);
    const intervals = [
        { limit: 60, seconds: 1, unit: 'second' },
        { limit: 60, seconds: 60, unit: 'minute' },
        { limit: 24, seconds: 3_600, unit: 'hour' },
        { limit: 7, seconds: 86_400, unit: 'day' },
        { limit: 5, seconds: 604_800, unit: 'week' },
        { limit: 12, seconds: 2_629_800, unit: 'month' },
        { limit: Number.POSITIVE_INFINITY, seconds: 31_557_600, unit: 'year' },
    ] as const;

    let value = elapsedSeconds;
    let unit: Intl.RelativeTimeFormatUnit = 'second';
    for (const interval of intervals) {
        value = Math.round(elapsedSeconds / interval.seconds);
        unit = interval.unit;
        if (Math.abs(value) < interval.limit) break;
    }

    return new Intl.RelativeTimeFormat(undefined, { numeric: 'always' }).format(value, unit);
}

function ledgerPresentation(update: LedgerUpdate) {
    const { delta } = update;
    const amount =
        'usdc' in delta
            ? delta.usdc
            : 'amount' in delta
              ? delta.amount
              : 'netWithdrawnUsd' in delta
                ? delta.netWithdrawnUsd
                : 'accountValue' in delta
                  ? delta.accountValue
                  : '0';
    const isWithdrawal =
        delta.type === 'withdraw' ||
        delta.type === 'vaultWithdraw' ||
        (delta.type === 'accountClassTransfer' && !delta.toPerp) ||
        (delta.type === 'cStakingTransfer' && !delta.isDeposit) ||
        (delta.type === 'borrowLend' && delta.operation === 'withdraw');

    return {
        amount: formatPerpsUsd(new BigNumber(amount).abs().multipliedBy(isWithdrawal ? -1 : 1), { signed: true }),
        isWithdrawal,
        label: isWithdrawal ? t`Withdraw` : t`Add Funds`,
    };
}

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

const TradingHistoryCard = memo(function TradingHistoryCard({ fill, szDecimals }: { fill: Fill; szDecimals: number }) {
    const pnl = getPerpsNetClosedPnl(fill.closedPnl, fill.fee);
    const coinDisplayName = toPerpsCoinDisplayName(fill.coin);

    return (
        <article className="rounded-xl border border-[#f5f5f5] bg-white p-4 text-lightTextMain dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-50">
            <div className="flex items-center gap-2">
                <TokenIcon
                    size={36}
                    disableBadge
                    symbol={coinDisplayName}
                    icon={`https://app.hyperliquid.xyz/coins/${encodeURIComponent(fill.coin)}.svg`}
                    className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                    <button
                        type="button"
                        className="flex max-w-full items-center gap-1 text-sm font-semibold leading-5"
                        onClick={() => void openPerpsMarketOnWeb(fill.coin)}
                    >
                        <span className="truncate">{coinDisplayName}USDC</span>
                        <CoinArrowIcon className="size-3 shrink-0" />
                    </button>
                    <p className="text-xs leading-[14px] text-[#767676]">
                        <FillDirectionLabel direction={fill.dir} />
                    </p>
                </div>
                <strong
                    className={cn(
                        'shrink-0 text-sm font-semibold leading-5',
                        pnl.isPositive() && 'text-[#3dc233]',
                        pnl.isNegative() && 'text-[#ff3545]',
                    )}
                >
                    {formatPerpsPnl(pnl)}
                </strong>
            </div>

            <dl className="mt-3 grid grid-cols-3 gap-2">
                <HistoryMetric label={<Trans>Price</Trans>} value={`$${formatPerpsPrice(fill.px, szDecimals)}`} />
                <HistoryMetric label={<Trans>Position Size</Trans>} value={formatPerpsSize(fill.sz, szDecimals)} />
                <HistoryMetric
                    align="right"
                    label={<Trans>Trade Value</Trans>}
                    value={formatPerpsUsd(new BigNumber(fill.px).multipliedBy(fill.sz))}
                />
            </dl>
            <time className="mt-3 block text-xs leading-[14px] text-[#767676]">{formatTradingDate(fill.time)}</time>
        </article>
    );
});

const AccountActivityCard = memo(function AccountActivityCard({ update }: { update: LedgerUpdate }) {
    const presentation = ledgerPresentation(update);
    const ActivityIcon = presentation.isWithdrawal ? AccountWithdrawIcon : AccountDepositIcon;

    return (
        <article className="flex items-center gap-2 rounded-xl border border-[#f5f5f5] bg-white p-3 text-lightTextMain dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-50">
            <ActivityIcon className="size-10 shrink-0" />
            <div className="min-w-0 flex-1">
                <h2 className="truncate text-sm font-semibold leading-5">{presentation.label}</h2>
                <time className="block text-xs leading-[14px] text-[#767676]">{formatRelativeTime(update.time)}</time>
            </div>
            <strong
                className={cn(
                    'shrink-0 text-sm font-semibold leading-5',
                    presentation.isWithdrawal ? 'text-[#ff3545]' : 'text-[#3dc233]',
                )}
            >
                {presentation.amount}
            </strong>
        </article>
    );
});

function PerpsHistory() {
    const client = usePerpsClient();
    const markets = usePerpsMarkets();
    const address = useCachedEvmAddress() as `0x${string}` | null;
    const [tab, setTab] = useState<'trading' | 'account'>('trading');
    const fills = useQuery({
        queryKey: ['hyperliquid', 'perps-history', 'fills', address],
        enabled: Boolean(address),
        queryFn: () => client.info.userFills({ user: address!, aggregateByTime: true }),
    });
    const ledger = useQuery({
        queryKey: ['hyperliquid', 'perps-history', 'ledger', address],
        enabled: Boolean(address),
        queryFn: () => client.info.userNonFundingLedgerUpdates({ user: address! }),
    });
    const ledgerData = useMemo(() => [...(ledger.data ?? [])].sort((a, b) => b.time - a.time), [ledger.data]);
    const szDecimalsByCoin = useMemo(
        () =>
            new Map(
                (markets.data ?? []).flatMap((metadata) =>
                    metadata.universe.map((coin) => [coin.name, coin.szDecimals] as const),
                ),
            ),
        [markets.data],
    );
    const isLoading = tab === 'trading' ? fills.isLoading || markets.isPending : ledger.isLoading;
    const isEmpty = tab === 'trading' ? !fills.data?.length : !ledgerData.length;

    return (
        <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white text-lightTextMain dark:bg-neutral-950 dark:text-neutral-50">
            <NavigationBar className="shrink-0 leading-6" backIcon={<BackIcon className="size-6" />}>
                <Trans>History</Trans>
            </NavigationBar>

            <main className="no-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-6">
                <div role="tablist" aria-label={t`Perpetuals history`} className="flex w-full">
                    <HistoryTab selected={tab === 'trading'} onClick={() => setTab('trading')}>
                        <Trans>Trading History</Trans>
                    </HistoryTab>
                    <HistoryTab selected={tab === 'account'} onClick={() => setTab('account')}>
                        <Trans>Account Activities</Trans>
                    </HistoryTab>
                </div>

                <div className="mt-4 space-y-4">
                    {isLoading ? (
                        <p className="py-12 text-center text-sm text-[#767676]">
                            <Trans>Loading…</Trans>
                        </p>
                    ) : null}
                    {!isLoading && isEmpty ? (
                        <p className="py-12 text-center text-sm text-[#767676]">
                            <Trans>No history yet</Trans>
                        </p>
                    ) : null}
                    {tab === 'trading'
                        ? fills.data?.map((fill) => {
                              const szDecimals = szDecimalsByCoin.get(fill.coin);
                              return szDecimals === undefined ? null : (
                                  <TradingHistoryCard
                                      key={`${fill.oid}-${fill.hash}-${fill.time}`}
                                      fill={fill}
                                      szDecimals={szDecimals}
                                  />
                              );
                          })
                        : null}
                    {tab === 'account'
                        ? ledgerData.map((update) => (
                              <AccountActivityCard key={`${update.hash}-${update.time}`} update={update} />
                          ))
                        : null}
                </div>
            </main>
        </div>
    );
}

function HistoryTab({
    selected,
    onClick,
    children,
}: {
    selected: boolean;
    onClick(): void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={selected}
            className="h-9 flex-1 border-b-[2.5px] border-transparent px-1 text-base font-semibold leading-6 text-[#767676] aria-selected:border-lightTextMain aria-selected:text-lightTextMain dark:aria-selected:border-neutral-50 dark:aria-selected:text-neutral-50"
            onClick={onClick}
        >
            {children}
        </button>
    );
}

function HistoryMetric({
    label,
    value,
    align = 'left',
}: {
    label: React.ReactNode;
    value: string;
    align?: 'left' | 'right';
}) {
    return (
        <div className={cn('min-w-0', align === 'right' && 'text-right')}>
            <dd className="truncate text-sm font-semibold leading-5">{value}</dd>
            <dt className="truncate text-xs font-medium leading-[14px] text-[#767676]">{label}</dt>
        </div>
    );
}
