import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatPercentRate } from '@dimensiondev/utils/formatPercentRate';
import { t } from '@lingui/core/macro';
import { useQuery } from '@tanstack/react-query';
import { useAtom } from 'jotai';
import { memo, useState } from 'react';

import { CurrencyAmount } from '#/components/Bet/CurrencyAmount.js';
import { MaskedValue } from '#/components/FireflyWallet/MaskedValue.js';
import { PortfolioChart } from '#/components/FireflyWallet/PortfolioChart.js';
import { formatPnlUSD } from '#/helpers/formatPnlUSD.js';
import { formatPortfolioUSD } from '#/helpers/formatPortfolioUSD.js';
import { useCachedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { useShrinkToFit } from '#/hooks/useShrinkToFit.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';
import { getWalletPortfolioSummaryQueryOptions } from '#/queries/firefly/getWalletPortfolioSummaryQueryOptions.js';
import { walletPrivacyMaskedAtom } from '#/store/walletPrivacy.js';

/**
 * Total-assets hero of the wallets home (Figma 2567:21225): aggregated value
 * across the sub-accounts (kept client-side, feeds the plus affordance and
 * transfer defaults), click to toggle the privacy mask. The 24h change row
 * (+$x(+y%)) and the sparkline come from the Firefly portfolio summary
 * (FW-8196); the headline itself stays off that endpoint.
 */
export const TotalAssetsCard = memo(function TotalAssetsCard() {
    const { total, isLoading } = useTotalPortfolioValue();
    const [masked, setMasked] = useAtom(walletPrivacyMaskedAtom);
    const [chartExpanded, setChartExpanded] = useState(false);
    const { evmAddress, solanaAddress } = useCachedWalletAddresses();
    const portfolioAddress = evmAddress ?? solanaAddress ?? undefined;
    const { data: totalAssets } = useQuery(getWalletPortfolioSummaryQueryOptions(portfolioAddress, 'total'));
    const { ref, scale } = useShrinkToFit<HTMLDivElement>();

    return (
        <section className="w-full p-4">
            <div className="flex items-start justify-between gap-3">
                <ClickableButton
                    className="cursor-pointer text-left"
                    aria-label={masked ? t`Show balances` : t`Hide balances`}
                    onClick={() => setMasked((prev) => !prev)}
                >
                    {isLoading ? (
                        // Skeleton mirrors the loaded layout: value, 24h PnL row, sparkline.
                        <>
                            <div className="mb-2 h-10 w-32 animate-pulse rounded-lg bg-ui-v2-surface-elevated" />
                            <div className="h-5 w-28 animate-pulse rounded bg-ui-v2-surface-elevated" />
                        </>
                    ) : (
                        <>
                            <MaskedValue className="text-5xl font-semibold leading-none text-main">
                                <div
                                    ref={ref}
                                    className="origin-left"
                                    style={scale < 1 ? { transform: `scale(${scale})` } : undefined}
                                >
                                    <CurrencyAmount amount={total} formatted={formatPortfolioUSD(total)} />
                                </div>
                            </MaskedValue>
                            {totalAssets ? (
                                <MaskedValue
                                    className={classNames(
                                        'mt-2 whitespace-nowrap font-mono text-sm font-medium leading-5',
                                        Number(totalAssets.pnl_24h) >= 0
                                            ? 'text-ui-v2-text-success'
                                            : 'text-ui-v2-text-accent',
                                    )}
                                >
                                    {formatPnlUSD(totalAssets.pnl_24h)}(
                                    {formatPercentRate(Number(totalAssets.pnl_24h_percent) / 100)})
                                </MaskedValue>
                            ) : null}
                        </>
                    )}
                </ClickableButton>
                {/* The sparkline's box stays reserved in every state — masking the
                    balances or expanding the chart must not shift the page below. */}
                <div className="mt-4 h-16 w-[88px] shrink-0">
                    {isLoading ? (
                        <div className="size-full animate-pulse rounded-lg bg-ui-v2-surface-elevated" />
                    ) : masked || chartExpanded ? null : (
                        <PortfolioChart
                            address={portfolioAddress}
                            accountType="total"
                            onExpand={() => setChartExpanded(true)}
                        />
                    )}
                </div>
            </div>
            {masked || !chartExpanded ? null : (
                <PortfolioChart
                    variant="expanded"
                    address={portfolioAddress}
                    accountType="total"
                    className="mt-4"
                    onCollapse={() => setChartExpanded(false)}
                />
            )}
        </section>
    );
});
