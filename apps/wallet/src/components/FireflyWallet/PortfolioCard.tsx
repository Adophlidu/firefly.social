import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useAtom } from 'jotai';
import { memo, type ReactNode, useState } from 'react';

import { CurrencyAmount } from '#/components/Bet/CurrencyAmount.js';
import { MaskedValue } from '#/components/FireflyWallet/MaskedValue.js';
import { PortfolioChart } from '#/components/FireflyWallet/PortfolioChart.js';
import { formatPortfolioUSD } from '#/helpers/formatPortfolioUSD.js';
import { useShrinkToFit } from '#/hooks/useShrinkToFit.js';
import type { PortfolioAccountType } from '#/providers/types/Firefly.js';
import { walletPrivacyMaskedAtom } from '#/store/walletPrivacy.js';

interface Props {
    /** Sub-account USD value as a decimal string. */
    value: string;
    /** Overrides the formatted value (e.g. `$--` while a part of it is unknown). */
    formattedValue?: string;
    isLoading?: boolean;
    /** Overrides the default "Portfolio" label. */
    label?: ReactNode;
    /** Right side of the label row (e.g. the Available balance). */
    labelExtra?: ReactNode;
    /** Extra rows under the value (PnL, Available, margin boxes, …). */
    children?: ReactNode;
    /** Full-width card footer (Transfer/Explore buttons). */
    actions?: ReactNode;
    /** Wallet address feeding the portfolio summary / chart queries. */
    address?: string;
    /** Which sub-account bucket the sparkline and expanded chart render; no chart without one. */
    accountType?: PortfolioAccountType;
    className?: string;
}

/**
 * Portfolio hero card of the sub-account pages (Figma 2344:3122): white card
 * with label, value with privacy mask and PnL; a sparkline beside the value
 * that expands into the full-width area chart, and the Transfer/Explore pair
 * in the card footer.
 */
export const PortfolioCard = memo(function PortfolioCard({
    value,
    formattedValue,
    isLoading,
    label,
    labelExtra,
    children,
    actions,
    address,
    accountType,
    className,
}: Props) {
    const [masked, setMasked] = useAtom(walletPrivacyMaskedAtom);
    const [chartExpanded, setChartExpanded] = useState(false);
    const { ref, scale } = useShrinkToFit<HTMLDivElement>();

    return (
        <section className={cn('mx-4 mt-2 rounded-2xl bg-ui-v2-surface-base p-3', className)}>
            <div className="flex w-full items-center justify-between gap-2">
                <div className="text-sm font-medium leading-5 text-second">{label ?? <Trans>Portfolio</Trans>}</div>
                {labelExtra}
            </div>
            <div className="mt-4 flex items-start justify-between gap-4">
                <div className="flex min-w-0 flex-1 flex-col items-start">
                    <ClickableButton
                        className="cursor-pointer text-left"
                        aria-label={masked ? t`Show balances` : t`Hide balances`}
                        onClick={() => setMasked((prev) => !prev)}
                    >
                        {isLoading ? (
                            <Skeleton className="mb-2 h-10 w-32 rounded-lg" />
                        ) : (
                            <MaskedValue className="text-5xl font-semibold leading-none text-main">
                                <div
                                    ref={ref}
                                    className="origin-left"
                                    style={scale < 1 ? { transform: `scale(${scale})` } : undefined}
                                >
                                    <CurrencyAmount
                                        amount={value}
                                        formatted={formattedValue ?? formatPortfolioUSD(value)}
                                    />
                                </div>
                            </MaskedValue>
                        )}
                    </ClickableButton>
                    {children}
                </div>
                {/* Reserved like the wallets-home hero: loading or expanding the
                    chart must not shift the card below. A card without a chart (no
                    `accountType`) has no slot, so its label extra sits flush right. */}
                {accountType ? (
                    <div className="h-16 w-[88px] shrink-0">
                        {chartExpanded ? null : (
                            <PortfolioChart
                                address={address}
                                accountType={accountType}
                                onExpand={() => setChartExpanded(true)}
                            />
                        )}
                    </div>
                ) : null}
            </div>
            {!accountType || !chartExpanded ? null : (
                <PortfolioChart
                    variant="expanded"
                    address={address}
                    accountType={accountType}
                    className="mt-4"
                    onCollapse={() => setChartExpanded(false)}
                />
            )}
            {actions ? <div className="mt-4">{actions}</div> : null}
        </section>
    );
});
