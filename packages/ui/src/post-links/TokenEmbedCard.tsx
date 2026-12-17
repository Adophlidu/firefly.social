import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { cn } from '@dimensiondev/utils/cn';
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
    /** Raw contract address — copied verbatim by the copy button; empty for a native coin (no address row). */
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
    /** Direction fallback when `changePercent` is missing: up unless explicitly false. */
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
    // The 24h change is shown unsigned, so its own sign decides the direction.
    const up = typeof changePercent === 'number' ? changePercent >= 0 : isUp !== false;
    return (
        <div
            {...rest}
            className={cn(
                'border-line bg-lightBg flex cursor-default flex-col gap-3 rounded-2xl border p-3',
                className,
            )}
            onClick={(event) => event.stopPropagation()}
        >
            <div className="flex min-h-8 items-center gap-2">
                <div className="flex min-w-0 items-center gap-2 whitespace-nowrap">
                    <LinkComponent className="shrink-0" href={tokenPageUrl}>
                        {icon}
                    </LinkComponent>
                    <LinkComponent
                        className="text-main text-lg font-bold uppercase hover:underline"
                        href={tokenPageUrl}
                    >
                        {symbol}
                    </LinkComponent>
                    {securityBadge}
                    {address ? (
                        <span className="text-third font-inter flex min-w-0 items-center text-xs">
                            <span className="hidden truncate md:block">{addressLabel}</span>
                            <CopyTextButton text={address} />
                        </span>
                    ) : null}
                </div>
                {swapButton ? <div className="ml-auto shrink-0">{swapButton}</div> : null}
            </div>
            {/* Reserve 24px price + 4px gap + 24px market cap so late marketCap data does not grow the card. */}
            <div className="flex min-h-[52px] items-center gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-main text-xl font-bold leading-6">${price}</strong>
                        <span
                            className={cn(
                                'text-medium inline-flex h-5 items-center gap-0.5 rounded px-1 font-bold',
                                up ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger',
                            )}
                        >
                            <ChevronUpIcon
                                width={14}
                                height={14}
                                className={cn('shrink-0', up ? null : 'rotate-180')}
                            />
                            {typeof changePercent === 'number' ? `${Math.abs(changePercent).toFixed(2)}%` : null}
                            <span className="font-normal opacity-70">
                                <Trans>24h</Trans>
                            </span>
                        </span>
                    </div>
                    {marketCap ? (
                        <div className="text-medium text-secondary flex flex-wrap items-center gap-x-1 leading-6">
                            <Trans>Market Cap</Trans>
                            <span className="text-main whitespace-nowrap font-bold">{marketCap}</span>
                            {rank ? <span className="whitespace-nowrap">· #{rank}</span> : null}
                        </div>
                    ) : null}
                </div>
                <div className={cn('ml-auto h-10 w-20 shrink-0 md:w-[120px]', isChartLoading ? 'animate-pulse' : null)}>
                    {chart}
                </div>
            </div>
        </div>
    );
});
