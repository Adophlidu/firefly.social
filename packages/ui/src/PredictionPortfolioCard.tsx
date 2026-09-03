import type { PredictionPlatform } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { type ComponentType, memo, type MouseEvent, type ReactNode } from 'react';

import { CopyTextButton } from '#/CopyTextButton.js';
import { PredictionPlatformIcon } from '#/PredictionPlatformIcon.js';
import { PredictionPlatformName } from '#/PredictionPlatformName.js';

export interface PredictionPortfolioCardLinkProps {
    href: string;
    onClick?: (event: MouseEvent) => void;
    className?: string;
    children?: ReactNode;
    'data-disable-progress'?: boolean;
}

export interface PredictionPortfolioCardProps {
    platform: PredictionPlatform;
    /** Platform display name; falls back to `<PredictionPlatformName>` when empty. */
    platformName?: string | null;
    /** Raw proxy-wallet address — copied verbatim by the copy button. */
    proxyAddress: string;
    /** Shortened proxy address for display, e.g. `0x1234…ab`. */
    proxyLabel: ReactNode;
    /** Pre-formatted portfolio value, e.g. `$1,240.00`. */
    portfolio: ReactNode;
    /** Pre-formatted PnL, e.g. `+$340`. */
    pnl: ReactNode;
    /** Colours the PnL red when true, green otherwise. */
    pnlNegative?: boolean;
    href: string;
    onClick?: (event: MouseEvent) => void;
    className?: string;
    /**
     * Renders the card anchor. Injected so this package stays framework-agnostic;
     * apps/web passes its Next.js link shim.
     */
    LinkComponent: ComponentType<PredictionPortfolioCardLinkProps>;
}

/**
 * Presentational prediction-market portfolio card — the embed shown for a
 * `prediction_profile` post link. The app owns the route, the telemetry, and
 * the number formatting; see apps/web `components/Prediction/PredictionProfileCardUI.tsx`.
 */
export const PredictionPortfolioCard = memo<PredictionPortfolioCardProps>(function PredictionPortfolioCard({
    platform,
    platformName,
    proxyAddress,
    proxyLabel,
    portfolio,
    pnl,
    pnlNegative = false,
    href,
    onClick,
    className,
    LinkComponent,
}) {
    return (
        <LinkComponent
            className={classNames('bg-primaryBottom flex flex-col gap-3 rounded-xl p-3 md:flex-row', className)}
            href={href}
            onClick={onClick}
            data-disable-progress
        >
            <div className="text-main flex min-w-0 flex-1 shrink-0 items-center gap-2">
                <PredictionPlatformIcon platform={platform} className="shrink-0 rounded-full" size={32} />
                <div className="flex h-9 min-w-0 flex-1 flex-col items-start">
                    <div className="w-full shrink-0 truncate text-sm font-semibold">
                        {platformName || <PredictionPlatformName platform={platform} />}
                    </div>
                    <div className="text-second flex items-center text-[13px] font-medium">
                        {proxyLabel}
                        <CopyTextButton
                            className="text-second ml-2"
                            size={14}
                            text={proxyAddress}
                            data-prevent-progress
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                            }}
                        />
                    </div>
                </div>
            </div>
            <div className="flex min-w-0 flex-1 shrink-0 justify-between gap-3 pl-10 md:pl-0">
                <div className="flex h-9 flex-1 shrink-0 flex-col items-start justify-between gap-1">
                    <div className="text-second text-xs">
                        <Trans>Portfolio</Trans>
                    </div>
                    <div className="text-main relative text-sm font-semibold">{portfolio}</div>
                </div>
                <div className="flex h-9 flex-1 shrink-0 flex-col items-end justify-between gap-1">
                    <div className="text-second text-xs">
                        <Trans>PnL</Trans>
                    </div>
                    <div className="relative">
                        <span
                            className={classNames(
                                'text-sm font-semibold',
                                pnlNegative ? 'text-danger' : 'text-success',
                            )}
                        >
                            {pnl}
                        </span>
                    </div>
                </div>
            </div>
        </LinkComponent>
    );
});
