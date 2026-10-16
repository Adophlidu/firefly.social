import { CaretUpIcon } from '@dimensiondev/icons/CaretUpIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type ComponentType, type HTMLAttributes, memo, type MouseEvent, type ReactNode } from 'react';

import { CopyTextButton } from '#/CopyTextButton.js';

export interface TokenEmbedCardLinkProps {
    href: string;
    className?: string;
    children?: ReactNode;
    onClick?: (event: MouseEvent) => void;
}

export interface TokenEmbedCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    symbol: string;
    /** Firefly token detail page for the icon + ticker links. */
    tokenPageUrl: string;
    /** Raw contract address — copied verbatim by the copy button. */
    address: string;
    /** Shortened address for display, e.g. `0x1234…ab`. */
    addressLabel: ReactNode;
    /** Pre-formatted market cap, e.g. `$1.2M`. Hides the row when falsy. */
    marketCap?: ReactNode;
    rank?: number | null;
    /** 24h price change, percent. Hides the value when nullish; the arrow still shows. */
    changePercent?: number | null;
    /** Fully formatted price node (incl. shrank sub-zeros), rendered after a `$`. */
    price?: ReactNode;
    /** Up when true (or undefined while the series loads); down when explicitly false. */
    isUp?: boolean;
    /** Pulses the chart slot while the price series is loading. */
    isChartLoading?: boolean;
    /** `<TokenIcon>` from the app. */
    icon: ReactNode;
    /** `<SecurityBadge>` from the app; omit when the token has no security data. */
    securityBadge?: ReactNode;
    /** `<SwapButton>` from the app; omit for non-tradable tokens. */
    swapButton?: ReactNode;
    /** `<SimplePriceChart>` from the app. */
    chart: ReactNode;
    /**
     * Renders the icon + ticker anchors. Injected so this package stays
     * framework-agnostic; apps/web passes its Next.js link shim.
     */
    LinkComponent: ComponentType<TokenEmbedCardLinkProps>;
}

/**
 * Presentational token embed card — the card shown for a contract-address post
 * link (and Farcaster token URLs). The app owns the token / price / security
 * fetches, the swap button, and the chart; see apps/web
 * `components/EmbedCards/TokenCard.tsx`.
 */
export const TokenEmbedCard = memo<TokenEmbedCardProps>(function TokenEmbedCard({
    symbol,
    tokenPageUrl,
    address,
    addressLabel,
    marketCap,
    rank,
    changePercent,
    price,
    isUp,
    isChartLoading = false,
    icon,
    securityBadge,
    swapButton,
    chart,
    LinkComponent,
    className,
    ...rest
}) {
    return (
        <div
            {...rest}
            className={classNames(
                'border-line bg-lightBg flex cursor-default flex-col rounded-2xl border px-3 py-[7px]',
                className,
            )}
            onClick={(event) => event.stopPropagation()}
        >
            <div className="flex h-[47.5px] items-center">
                <div className="text-second flex items-center gap-2 whitespace-nowrap">
                    <LinkComponent href={tokenPageUrl}>{icon}</LinkComponent>
                    <LinkComponent
                        className="text-main ml-[2px] text-lg font-bold uppercase hover:underline"
                        href={tokenPageUrl}
                    >
                        {symbol}
                    </LinkComponent>
                    {securityBadge}
                    <span className="text-third font-inter max-w-28 truncate text-sm font-bold">{addressLabel}</span>
                    <CopyTextButton text={address} />
                </div>
                {swapButton}
            </div>
            <div className="flex">
                <div className="flex flex-col gap-1">
                    {marketCap ? (
                        <div className="flex min-h-[22px] items-center gap-1 leading-[22px]">
                            <Trans>
                                <strong className="text-2xl font-bold leading-[22px]">{marketCap}</strong>
                                <span className="text-medium text-secondary" title={t`Market Cap`}>
                                    MC
                                </span>
                                {rank ? (
                                    <span className="bg-highlight inline-flex h-[14px] items-center rounded px-1 py-0.5 text-[10px] text-white">
                                        Rank #{rank}
                                    </span>
                                ) : null}
                            </Trans>
                        </div>
                    ) : null}
                    <div className="text-medium flex items-center gap-1">
                        <Trans>
                            <CaretUpIcon
                                width={16}
                                height={16}
                                className={isUp ? 'text-success shrink-0' : 'text-fail shrink-0 rotate-180'}
                            />
                            {typeof changePercent === 'number' ? (
                                <span className={isUp ? 'text-success' : 'text-fail'}>{changePercent.toFixed(2)}%</span>
                            ) : null}
                            <span className="text-medium text-secondary">today</span>
                            <strong className="font-bold">${price}</strong>
                        </Trans>
                    </div>
                </div>
                <div
                    className={classNames(
                        'ml-auto max-h-[48px] max-w-[180px] overflow-auto',
                        isChartLoading ? 'animate-pulse' : null,
                    )}
                >
                    {chart}
                </div>
            </div>
        </div>
    );
});
