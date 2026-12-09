'use client';

import { IS_PRODUCTION } from '@dimensiondev/constants';
import { PredictionPlatform } from '@dimensiondev/enums';
import { CardIcon } from '@dimensiondev/icons/CardIcon';
import { PerpetualsIcon } from '@dimensiondev/icons/PerpetualsIcon';
import { PredictionsIcon } from '@dimensiondev/icons/PredictionsIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { WalletAddressesHoverCard } from '@dimensiondev/ui/WalletAddressesHoverCard';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { type ComponentType, memo, type ReactNode, type SVGProps, useState } from 'react';

import {
    useFireflyPortfolioValues,
    useFireflyProfilePredictionsProxy,
} from '#/components/FireflyProfile/hooks/useFireflyPortfolioValues.js';
import { PortfolioChart } from '#/components/FireflyProfile/PortfolioChart.js';
import { PortfolioPercent, PortfolioValue } from '#/components/FireflyProfile/PortfolioValue.js';
import { STALE_TIMES } from '#/constants/query.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';
import { Link } from '#/esm/Link.js';
import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useOpenFireflyWallet } from '#/hooks/useOpenFireflyWallet.js';
import { getWalletPortfolioChart, getWalletPortfolioSummary } from '#/providers/firefly/endpoint/getWalletPortfolio.js';
import { PORTFOLIO_RANGES, type PortfolioRange, type WalletPortfolioAccount } from '#/providers/types/Firefly.js';

interface ModuleCardProps {
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    iconClassName: string;
    title: ReactNode;
    /** Current USD value; undefined renders "--". */
    value?: string;
    /** 24h change from the portfolio summary. */
    account?: WalletPortfolioAccount;
    loading: boolean;
    /** Page the card links to; takes precedence over onClick. */
    href?: string;
    /** Owner only: opens this module in the Firefly Wallet drawer. */
    onClick?: () => void;
    /** Controls at the right of the title row, outside the card's click target. */
    actions?: ReactNode;
}

const ModuleCard = memo(function ModuleCard({
    icon: Icon,
    iconClassName,
    title,
    value,
    account,
    loading,
    href,
    onClick,
    actions,
}: ModuleCardProps) {
    const content = (
        <>
            <span className="flex h-7 items-center gap-1.5 text-sm text-second">
                <span className={cn('flex size-6 items-center justify-center rounded-full text-white', iconClassName)}>
                    <Icon width={14} height={14} />
                </span>
                {title}
            </span>
            <span className="mt-4 flex items-end justify-between gap-2">
                {loading ? (
                    <Skeleton className="h-6 w-24 rounded" />
                ) : value !== undefined ? (
                    <>
                        <PortfolioValue value={value} className="text-lg" />
                        {account ? <PortfolioPercent percent={account.pnl_24h_percent} /> : null}
                    </>
                ) : (
                    <span className="font-mono text-lg font-medium text-second">--</span>
                )}
            </span>
        </>
    );
    const className = 'flex flex-col rounded-xl bg-bg p-3 text-left';
    const card = href ? (
        <Link href={href} className={cn(className, 'w-full hover:bg-lightBg')}>
            {content}
        </Link>
    ) : onClick ? (
        <button type="button" onClick={onClick} className={cn(className, 'w-full hover:bg-lightBg')}>
            {content}
        </button>
    ) : (
        <div className={className}>{content}</div>
    );
    if (!actions) return card;
    // A button can't hold the actions' own buttons, so they sit over the card's top-right corner.
    return (
        <div className="relative">
            {card}
            <div className="absolute right-3 top-3 flex items-center">{actions}</div>
        </div>
    );
});

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// with every RSC payload, which drops the state Next kept in the hidden page (#12805).
export function FireflyPortfolio() {
    const { evmAddress, solanaAddress, isOwner } = useFireflyProfile();
    const address = evmAddress ?? solanaAddress;
    const [range, setRange] = useState<PortfolioRange>('1D');
    const openFireflyWallet = useOpenFireflyWallet();

    const { data: summary, isLoading: isSummaryLoading } = useQuery({
        queryKey: ['wallet-portfolio-summary', address?.toLowerCase()],
        enabled: !!address,
        staleTime: STALE_TIMES.MINUTE_1,
        queryFn: () => getWalletPortfolioSummary(address!),
    });
    const { data: chart, isLoading: isChartLoading } = useQuery({
        queryKey: ['wallet-portfolio-chart', address?.toLowerCase(), 'total', range],
        enabled: !!address,
        staleTime: range === '1D' ? STALE_TIMES.MINUTE_1 : STALE_TIMES.MINUTE_5,
        placeholderData: keepPreviousData,
        queryFn: () => getWalletPortfolioChart(address!, 'total', range),
    });

    const values = useFireflyPortfolioValues(summary?.predictions.usd_value);
    const loading = !!address && (isSummaryLoading || values.isLoading);
    const total = summary?.total_assets;
    const open = (path: string) => (isOwner ? () => openFireflyWallet({ path }) : undefined);

    const { proxy: predictionsProxy } = useFireflyProfilePredictionsProxy();

    // Nothing held now and nothing in this range: a flat $0.00 line says less than an empty state.
    // The range tabs stay, so a wallet emptied long ago can still open its older history.
    const isEmpty =
        !loading && !!chart && Number(values.total) === 0 && chart.points.every((point) => Number(point.value) === 0);

    return (
        <div className="flex flex-col gap-4 px-6 py-4">
            <div className="flex flex-col gap-1">
                <span className="flex items-center gap-2 text-sm text-second">
                    <Trans>Asset Overview</Trans>
                    {total ? <PortfolioPercent percent={chart?.pnl_percent ?? total.pnl_24h_percent} /> : null}
                </span>
                {loading ? (
                    <Skeleton className="h-9 w-40 rounded" />
                ) : (
                    <PortfolioValue value={values.total} className="text-[32px] leading-9" centsClassName="text-base" />
                )}
            </div>

            {isEmpty ? (
                <div className="flex h-[184px] w-full rounded-xl bg-bg">
                    <NoResultsFallback size="md" fill message={<Trans>No assets yet</Trans>} />
                </div>
            ) : chart?.points.length ? (
                <PortfolioChart points={chart.points} positive={Number(chart.pnl_percent) >= 0} />
            ) : isChartLoading ? (
                <Skeleton className="h-[184px] w-full rounded-xl" />
            ) : (
                <div className="h-[184px] w-full rounded-xl bg-bg" />
            )}

            <div className="flex justify-center">
                <Tabs<PortfolioRange> value={range} onChange={setRange} variant="solid">
                    {PORTFOLIO_RANGES.map((value) => (
                        <Tab key={value} value={value}>
                            {value}
                        </Tab>
                    ))}
                </Tabs>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <ModuleCard
                    icon={WalletIcon}
                    iconClassName="bg-[#f7931a]"
                    title={<Trans>Tokens</Trans>}
                    value={address ? values.tokens : undefined}
                    account={summary?.tokens}
                    loading={loading}
                    onClick={open('/tokens')}
                    actions={
                        <WalletAddressesHoverCard
                            evmAddress={evmAddress}
                            solanaAddress={solanaAddress}
                            label={t`Wallet addresses`}
                            onCopied={() => enqueueSuccessMessage(t`Address copied`)}
                        />
                    }
                />
                <ModuleCard
                    icon={PredictionsIcon}
                    iconClassName="bg-[#7b61ff]"
                    title={<Trans>Predictions</Trans>}
                    value={address ? values.predictions : undefined}
                    account={summary?.predictions}
                    loading={loading}
                    href={
                        predictionsProxy
                            ? RouteResolver.betsProfile(predictionsProxy, { platform: PredictionPlatform.Polymarket })
                            : undefined
                    }
                    onClick={open('/bet')}
                />
                <ModuleCard
                    icon={PerpetualsIcon}
                    iconClassName="bg-[#1ec8c1]"
                    title={<Trans>Perps</Trans>}
                    value={address ? values.perps : undefined}
                    account={summary?.perps}
                    loading={loading}
                    href={evmAddress ? RouteResolver.perpsProfile(evmAddress) : undefined}
                    onClick={open('/perps')}
                />
                {/* Cards has no portfolio bucket yet (FW-8362), so it stays out of production. */}
                {IS_PRODUCTION ? null : (
                    <ModuleCard
                        icon={CardIcon}
                        iconClassName="bg-[#f0458f]"
                        title={<Trans>Cards</Trans>}
                        loading={false}
                    />
                )}
            </div>
        </div>
    );
}
