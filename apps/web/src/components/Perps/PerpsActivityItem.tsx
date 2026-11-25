'use client';

import { useRouter } from '@bprogress/next';
import HypeliquidIcon from '@dimensiondev/assets/brands/hyperliquid.svg';
import { Source } from '@dimensiondev/enums';
import { useHover } from '@dimensiondev/hooks/useHover';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { useDisableScrollRestore } from '@dimensiondev/ui/DisableScrollRestore';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { isUndefined } from 'lodash-es';
import { memo, type ReactNode, useRef } from 'react';
import type { Address } from 'viem';

import { Link } from '#/components/Link.js';
import { toPerpsCoinDisplayName, toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { PerpsActions } from '#/components/Perps/PerpsActions.js';
import { isPerpsActivityLong } from '#/components/Perps/perpsDirectionPresentation.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { WalletBaseMoreAction } from '#/components/WalletBaseMoreAction.js';
import { getEnsNameFromDisplayInfo } from '#/helpers/getEnsNameFromDisplayInfo.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { resolvePerpsActivityTraderInfo } from '#/helpers/resolveTraderInfoForPerpsActivity.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { resolvePerpsMarketSource } from '#/providers/telemetry/capturePerpsEvent.js';
import type { PerpsActivity } from '#/providers/types/Firefly.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

interface PerpsActivityItemProps {
    activity: PerpsActivity;
    listKey?: string;
    index?: number;
}

function resolveActionLabel(action: string): ReactNode {
    switch (action) {
        case 'Open':
            return <Trans id="perps.feed.action.opened">Opened</Trans>;
        case 'Close':
            return <Trans id="perps.feed.action.closed">Closed</Trans>;
        case 'Increased':
            return <Trans id="perps.feed.action.increased">Increased</Trans>;
        case 'Reduced':
            return <Trans id="perps.feed.action.reduced">Reduced</Trans>;
        case 'Flip':
            return <Trans id="perps.feed.action.reversed">Reversed</Trans>;
        default:
            return action;
    }
}

export const PerpsActivityItem = memo<PerpsActivityItemProps>(function PerpsActivityItem({ activity, listKey, index }) {
    const setScrollIndex = useGlobalState.use.setScrollIndex();
    const router = useRouter();
    const disableScrollRestore = useDisableScrollRestore();

    const traderInfo = resolvePerpsActivityTraderInfo(activity);
    const walletAddress = activity.wallet || activity.owner;
    const profileUrl = getProfileUrl({ source: Source.Wallet, profileId: walletAddress });
    const marketSource = resolvePerpsMarketSource(listKey);
    const tradePath = toPerpsMarketPath(activity.coin, marketSource);

    const isLong = isPerpsActivityLong(activity);
    const actionLabel = resolveActionLabel(activity.action);
    const leverage = activity.leverage_setting ? removeTrailingZeros(activity.leverage_setting) : '';
    const coinName = toPerpsCoinDisplayName(activity.coin);

    // A position reversal (backend action value 'Flip', labelled "Reversed")
    // flips the position direction. The from/to directions are derived from the
    // signed position sizes: pos_before (previous size) and pos_before + net_sz
    // (resulting size). Positive = Long, negative = Short.
    const isReversed = activity.action === 'Flip';
    const fromIsLong = Number(activity.pos_before) > 0;
    const toIsLong = isReversed ? Number(activity.pos_before) + Number(activity.net_sz) > 0 : isLong;

    // Pieces of the summary sentence ("$500 BTC 10x Long at $62,331"). The sentence itself
    // is one Lingui message so a locale can reorder them.
    const fromDirection = fromIsLong ? t`Long` : t`Short`;
    const toDirection = toIsLong ? t`Long` : t`Short`;
    const position = leverage ? `${leverage}x ${toDirection}` : toDirection;
    const notional = formatTokenUSD(activity.notional);
    const price = `$${formatPrice(activity.avg_px)}`;
    const saveScrollIndex = () => {
        if (listKey && !isUndefined(index) && !disableScrollRestore) setScrollIndex(listKey, index);
    };
    // The summary sits inside a ClickableArea that cancels clicks, so the chip stops
    // propagation itself to keep its own navigation (and Cmd/middle-click) working.
    const coin = (
        <Link
            href={tradePath}
            onClick={(event) => {
                event.stopPropagation();
                saveScrollIndex();
            }}
            className="mx-0.5 inline-flex h-7 items-center gap-1 rounded-full bg-bg py-1 pl-1 pr-2 align-middle text-lightMain hover:underline"
        >
            <PerpsCoinIcon coin={activity.coin} name={coinName} logo={activity.coin_info?.logo} size={20} />
            {coinName}
        </Link>
    );

    const root = useRef(null!);
    const isHovered = useHover(root);

    return (
        <motion.article
            ref={root}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
                const selection = window.getSelection();
                if (selection && selection.toString().length !== 0) return;
                saveScrollIndex();

                router.push(tradePath);
            }}
            onMouseEnter={() => {
                router.prefetch(tradePath);
            }}
            className="flex cursor-pointer flex-col border-b border-line px-4 py-3"
        >
            <div className="flex gap-x-3">
                <div>
                    <Link href={profileUrl} onClick={stopPropagation}>
                        <Avatar
                            alt={walletAddress}
                            className="size-10 rounded-full"
                            src={traderInfo.avatarUrl}
                            size={40}
                        />
                    </Link>
                </div>
                <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 max-w-full flex-1 items-center gap-x-1 text-medium text-second">
                            <Link
                                href={profileUrl}
                                className="min-w-0 max-w-full truncate font-bold text-lightMain"
                                onClick={stopPropagation}
                            >
                                {traderInfo.displayName}
                            </Link>
                            {activity.event_at ? (
                                <span className="flex items-center whitespace-nowrap pl-1">
                                    · <TimestampFormatter time={Number(activity.event_at) * 1000} /> ·{' '}
                                    <HypeliquidIcon className="text-third" width={15} height={15} />
                                </span>
                            ) : null}
                        </div>

                        <ClickableArea className="shrink-0">
                            <WalletBaseMoreAction
                                address={walletAddress as Address}
                                ens={getEnsNameFromDisplayInfo(activity)}
                            />
                        </ClickableArea>
                    </div>
                    <ClickableArea className="flex flex-col gap-2">
                        <div className="text-sm leading-8 text-lightMain" data-testid="perps-activity-summary">
                            <span className="me-1 inline-flex h-[22px] items-center whitespace-nowrap rounded-lg border border-main px-2 align-middle font-normal leading-[22px]">
                                {actionLabel}
                            </span>
                            {isReversed ? (
                                <Trans>
                                    {notional} {coin}{' '}
                                    <span className={cn(fromIsLong ? 'text-success' : 'text-fail')}>
                                        {fromDirection}
                                    </span>
                                    →<span className={cn(toIsLong ? 'text-success' : 'text-fail')}>{position}</span> at{' '}
                                    {price}
                                </Trans>
                            ) : (
                                <Trans>
                                    {notional} {coin}{' '}
                                    <span className={cn(toIsLong ? 'text-success' : 'text-fail')}>{position}</span> at{' '}
                                    {price}
                                </Trans>
                            )}
                        </div>

                        <ShareButtonWithAnimationContext value={isHovered}>
                            <PerpsActions activity={activity} marketSource={marketSource} />
                        </ShareButtonWithAnimationContext>
                    </ClickableArea>
                </div>
            </div>
        </motion.article>
    );
});
