import { CartIcon } from '@dimensiondev/icons/CartIcon';
import { SwapIcon } from '@dimensiondev/icons/SwapIcon';
import { TagIcon } from '@dimensiondev/icons/TagIcon';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { Trans } from '@lingui/react/macro';
import { BigNumber } from 'bignumber.js';

import { Image } from '#/components/Image.js';
import type { SwapActivityPresentation } from '#/helpers/resolveSwapActivityPresentation.js';
import { getSafeSwapDisplayLabel } from '#/helpers/resolveSwapActivityPresentation.js';
import type { SwapActivity, SwapToken } from '#/providers/types/Firefly.js';

/** The fields the sentence reads; a Take builds them from its token-swap context. */
type SwapSentenceActivity = Pick<SwapActivity, 'from_token' | 'to_token' | 'dex_name' | 'dex_logo' | 'router_address'>;

interface SwapActivityHeaderProps {
    activity: SwapSentenceActivity;
    presentation: SwapActivityPresentation;
    className?: string;
}

function getPositiveNumber(value: string | null | undefined) {
    if (!value) return null;

    const result = new BigNumber(value);
    return result.isFinite() && result.isGreaterThan(0) ? result : null;
}

function getHistoricalValue(token: SwapToken | null | undefined) {
    const price = getPositiveNumber(token?.history_price);
    const amount = token?.amount_num ? new BigNumber(token.amount_num) : null;
    if (!price || !amount?.isFinite()) return null;

    const value = price.multipliedBy(amount);
    return value.isFinite() ? value.toFixed() : null;
}

function SwapActionTag({ kind }: Pick<SwapActivityPresentation, 'kind'>) {
    const icon =
        kind === 'buy' ? (
            <CartIcon className="size-3" />
        ) : kind === 'sell' ? (
            <TagIcon className="size-3" />
        ) : kind === 'bridge' ? (
            <TransferIcon className="size-3" />
        ) : (
            <SwapIcon className="size-3" />
        );

    return (
        <span className="me-1 inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-main px-2 align-middle font-normal leading-[22px] text-lightMain">
            {icon}
            {kind === 'buy' ? (
                <Trans id="swap.feed.action.bought">Bought</Trans>
            ) : kind === 'sell' ? (
                <Trans id="swap.feed.action.sold">Sold</Trans>
            ) : kind === 'bridge' ? (
                <Trans id="swap.feed.action.bridged">Bridged</Trans>
            ) : (
                <Trans id="swap.feed.action.swapped">Swapped</Trans>
            )}
        </span>
    );
}

function SwapTokenTag({ token }: { token: SwapToken | null | undefined }) {
    const symbol = getSafeSwapDisplayLabel(token?.symbol);
    if (!token || !symbol) return null;

    return (
        <span className="mx-0.5 inline-flex h-7 items-center gap-1 rounded-full bg-bg py-1 pl-1 pr-2 align-middle text-lightMain">
            <TokenIcon
                icon={token.logo ?? undefined}
                address={token.address}
                alt={symbol}
                name={symbol}
                disableBadge
                size={20}
            />
            {symbol}
        </span>
    );
}

function SwapPlatformTag({ activity }: { activity: SwapSentenceActivity }) {
    const platformName = getSafeSwapDisplayLabel(activity.dex_name);
    if (!platformName) return null;

    const platform = (
        <span className="inline-flex h-7 items-center gap-1 align-middle text-lightMain">
            {activity.dex_logo ? (
                <Image
                    src={activity.dex_logo}
                    alt={platformName}
                    className="size-4 rounded-full"
                    width={16}
                    height={16}
                    fallback="square"
                />
            ) : null}
            {platformName}
        </span>
    );

    // Kept on one line so a locale's closing bracket ("（经由 Uniswap）") cannot wrap on its own.
    return (
        <span className="whitespace-nowrap">
            <Trans>on {platform}</Trans>
        </span>
    );
}

/**
 * The sentence after the action tag. Every shape is one Lingui message so a
 * locale can reorder the pieces ("价值 $500 的 BTC，成交价 $62,331"); the pieces
 * that may be missing (value, price) pick a shorter message instead of an empty slot.
 */
function SwapActivitySentence({ activity, presentation }: Pick<SwapActivityHeaderProps, 'activity' | 'presentation'>) {
    const displayToken = presentation.targetToken;
    const historicalValue = getHistoricalValue(displayToken);
    const historicalPrice = getPositiveNumber(displayToken?.history_price);
    const value = historicalValue ? formatTokenUSD(historicalValue) : null;
    const price = historicalPrice ? formatTokenUSD(historicalPrice.toFixed()) : null;

    if (presentation.kind === 'swap' || presentation.kind === 'bridge') {
        const from = <SwapTokenTag token={activity.from_token} />;
        const to = <SwapTokenTag token={activity.to_token} />;

        return value ? (
            <Trans>
                {value} {from} to {to}
            </Trans>
        ) : (
            <Trans>
                {from} to {to}
            </Trans>
        );
    }

    if (!displayToken) return null;

    const token = <SwapTokenTag token={displayToken} />;
    if (!price) return token;

    return value ? (
        <Trans>
            {value} {token} at {price}
        </Trans>
    ) : (
        <Trans>
            {token} at {price}
        </Trans>
    );
}

export function SwapActivityHeader({ activity, presentation, className }: SwapActivityHeaderProps) {
    const platformName = getSafeSwapDisplayLabel(activity.dex_name);

    if (presentation.isLegacy) {
        if (!platformName && !activity.router_address) return null;

        return (
            <div className={cn('text-sm leading-8 text-lightMain', className)} data-testid="swap-activity-summary">
                <SwapActionTag kind={presentation.kind} />
                {platformName ? <SwapPlatformTag activity={activity} /> : null}
            </div>
        );
    }

    const showPlatform = !!presentation.targetToken && !!platformName;

    return (
        <div className={cn('text-sm leading-8 text-lightMain', className)} data-testid="swap-activity-summary">
            <SwapActionTag kind={presentation.kind} />
            <SwapActivitySentence activity={activity} presentation={presentation} />
            {showPlatform ? (
                <>
                    {' '}
                    <SwapPlatformTag activity={activity} />
                </>
            ) : null}
        </div>
    );
}
