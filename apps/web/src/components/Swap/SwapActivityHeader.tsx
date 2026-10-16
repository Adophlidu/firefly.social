import { CartIcon } from '@dimensiondev/icons/CartIcon';
import { SwapIcon } from '@dimensiondev/icons/SwapIcon';
import { TagIcon } from '@dimensiondev/icons/TagIcon';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { Trans } from '@lingui/react/macro';
import { BigNumber } from 'bignumber.js';

import { Image } from '#/components/Image.js';
import type { SwapActivityPresentation } from '#/helpers/resolveSwapActivityPresentation.js';
import { getSafeSwapDisplayLabel } from '#/helpers/resolveSwapActivityPresentation.js';
import type { SwapActivity, SwapToken } from '#/providers/types/Firefly.js';

interface SwapActivityHeaderProps {
    activity: SwapActivity;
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
        <span className="flex h-6 items-center gap-1.5 rounded-lg border border-main px-2 font-semibold text-main">
            {icon}
            {kind === 'buy' ? (
                <Trans>Bought</Trans>
            ) : kind === 'sell' ? (
                <Trans>Sold</Trans>
            ) : kind === 'bridge' ? (
                <Trans>Bridged</Trans>
            ) : (
                <Trans>Swapped</Trans>
            )}
        </span>
    );
}

function SwapTokenTag({ token }: { token: SwapToken | null | undefined }) {
    const symbol = getSafeSwapDisplayLabel(token?.symbol);
    if (!token || !symbol) return null;

    return (
        <span className="flex h-7 items-center gap-1 rounded-full bg-bg py-1 pl-1 pr-2 font-medium text-lightMain">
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

function SwapPlatformTag({ activity }: { activity: SwapActivity }) {
    const platformName = getSafeSwapDisplayLabel(activity.dex_name);
    if (!platformName) return null;

    return (
        <>
            <span>
                <Trans>on</Trans>
            </span>
            <span className="flex h-7 items-center gap-1 font-medium text-lightMain">
                {activity.dex_logo ? (
                    <Image
                        src={activity.dex_logo}
                        alt={platformName}
                        className="size-4 rounded-full"
                        width={16}
                        height={16}
                    />
                ) : null}
                {platformName}
            </span>
        </>
    );
}

export function SwapActivityHeader({ activity, presentation, className }: SwapActivityHeaderProps) {
    const platformName = getSafeSwapDisplayLabel(activity.dex_name);

    if (presentation.isLegacy) {
        if (!platformName && !activity.router_address) return null;

        return (
            <div className={classNames('flex flex-wrap items-center gap-2 text-sm text-lightMain', className)}>
                <SwapActionTag kind={presentation.kind} />
                {platformName ? <SwapPlatformTag activity={activity} /> : null}
            </div>
        );
    }

    const displayToken = presentation.targetToken;
    const historicalValue = getHistoricalValue(displayToken);
    const historicalPrice = getPositiveNumber(displayToken?.history_price);
    const showPair = presentation.kind === 'swap' || presentation.kind === 'bridge';

    return (
        <div className={classNames('flex flex-wrap items-center gap-x-1.5 gap-y-2 text-sm text-lightMain', className)}>
            <SwapActionTag kind={presentation.kind} />
            {historicalValue ? <span>{formatTokenUSD(historicalValue)}</span> : null}

            {showPair ? (
                <>
                    <SwapTokenTag token={activity.from_token} />
                    <span>
                        <Trans>to</Trans>
                    </span>
                    <SwapTokenTag token={activity.to_token} />
                </>
            ) : displayToken ? (
                <>
                    <SwapTokenTag token={displayToken} />
                    {historicalPrice ? (
                        <>
                            <span className="text-second">
                                <Trans>at</Trans>
                            </span>
                            <span>{formatTokenUSD(historicalPrice.toFixed())}</span>
                        </>
                    ) : null}
                </>
            ) : null}

            {displayToken ? <SwapPlatformTag activity={activity} /> : null}
        </div>
    );
}
