import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatPercentRate } from '@dimensiondev/utils/formatPercentRate';
import { t } from '@lingui/core/macro';
import { useAtom } from 'jotai';
import { memo, useMemo, useState } from 'react';

import { CurrencyAmount } from '#/components/Bet/CurrencyAmount.js';
import { MaskedValue } from '#/components/FireflyWallet/MaskedValue.js';
import { PortfolioChart } from '#/components/FireflyWallet/PortfolioChart.js';
import { formatPnlUSD } from '#/helpers/formatPnlUSD.js';
import { formatPortfolioUSD } from '#/helpers/formatPortfolioUSD.js';
import { usePortfolioValueHistory } from '#/hooks/usePortfolioValueHistory.js';
import { useShrinkToFit } from '#/hooks/useShrinkToFit.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';
import { walletPrivacyMaskedAtom } from '#/store/walletPrivacy.js';

/**
 * Total-assets hero of the wallets home (Figma 2567:21225): aggregated value
 * across the sub-accounts, click to toggle the privacy mask. The change row
 * (+$x(+y%)) and sparkline derive from the portfolio value history and stay
 * hidden until a history source exists (FW-8181 follow-up: no backend
 * total-portfolio history yet).
 */
export const TotalAssetsCard = memo(function TotalAssetsCard() {
    const { total, isLoading } = useTotalPortfolioValue();
    const [masked, setMasked] = useAtom(walletPrivacyMaskedAtom);
    const [chartExpanded, setChartExpanded] = useState(false);
    const { series } = usePortfolioValueHistory();
    const { ref, scale } = useShrinkToFit<HTMLDivElement>();

    const change = useMemo(() => {
        if (!series || series.length < 2) return null;
        const delta = series[series.length - 1] - series[0];
        const base = series[0];
        return { delta, rate: base > 0 ? delta / base : 0 };
    }, [series]);

    return (
        <section className="w-full p-4">
            <div className="flex items-start justify-between gap-3">
                <ClickableButton
                    className="cursor-pointer text-left"
                    aria-label={masked ? t`Show balances` : t`Hide balances`}
                    onClick={() => setMasked((prev) => !prev)}
                >
                    {isLoading ? (
                        <div className="mb-2 h-10 w-32 animate-pulse rounded-lg bg-primaryBottom" />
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
                            {change ? (
                                <div
                                    className={classNames(
                                        'mt-2 whitespace-nowrap font-mono text-sm font-medium leading-5',
                                        change.delta >= 0 ? 'text-ui-v2-text-success' : 'text-ui-v2-text-accent',
                                    )}
                                >
                                    {formatPnlUSD(change.delta)}({formatPercentRate(change.rate)})
                                </div>
                            ) : null}
                        </>
                    )}
                </ClickableButton>
                {masked || chartExpanded ? null : (
                    <PortfolioChart
                        series={series}
                        className="mt-4 shrink-0"
                        pnl={undefined}
                        onExpand={() => setChartExpanded(true)}
                    />
                )}
            </div>
            {masked || !chartExpanded ? null : (
                <PortfolioChart
                    variant="expanded"
                    series={series}
                    pnl={undefined}
                    className="mt-4"
                    onCollapse={() => setChartExpanded(false)}
                />
            )}
        </section>
    );
});
