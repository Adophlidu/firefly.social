'use client';

import HypeliquidIcon from '@dimensiondev/assets/brands/hyperliquid.svg';
import { Source } from '@dimensiondev/enums';
import { useHover } from '@dimensiondev/hooks/useHover';
import { resolvePerpsMarketIconBackground, resolvePerpsMarketIconUrl } from '@dimensiondev/perps-core/utils';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { useDisableScrollRestore } from '@dimensiondev/ui/DisableScrollRestore';
import { ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { first, isUndefined } from 'lodash-es';
import { memo, type ReactNode, useRef } from 'react';
import type { Address } from 'viem';

import { Avatar } from '#/components/Avatar.js';
import { FeedFollowSource } from '#/components/FeedFollowSource.js';
import { Image } from '#/components/Image.js';
import { Link } from '#/components/Link.js';
import { toPerpsCoinDisplayName, toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { PerpsActions } from '#/components/Perps/PerpsActions.js';
import { isPerpsActivityLong } from '#/components/Perps/perpsDirectionPresentation.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { WalletBaseMoreAction } from '#/components/WalletBaseMoreAction.js';
import { useRouter } from '#/esm/navigation.js';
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
    const directionLabel = isLong ? t`Long` : t`Short`;
    const leverage = activity.leverage_setting ? removeTrailingZeros(activity.leverage_setting) : '';
    const coinName = toPerpsCoinDisplayName(activity.coin);

    // A position reversal (backend action value 'Flip', labelled "Reversed")
    // flips the position direction. The from/to directions are derived from the
    // signed position sizes: pos_before (previous size) and pos_before + net_sz
    // (resulting size). Positive = Long, negative = Short.
    const isReversed = activity.action === 'Flip';
    const fromIsLong = Number(activity.pos_before) > 0;
    const toIsLong = Number(activity.pos_before) + Number(activity.net_sz) > 0;
    const logoUrl = activity.coin_info?.logo ?? resolvePerpsMarketIconUrl(activity.coin);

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
                if (listKey && !isUndefined(index) && !disableScrollRestore) setScrollIndex(listKey, index);

                router.push(tradePath);
            }}
            onMouseEnter={() => {
                router.prefetch(tradePath);
            }}
            className="flex cursor-pointer flex-col border-b border-line px-4 py-3"
        >
            {activity.followingSources?.length ? <FeedFollowSource source={first(activity.followingSources)} /> : null}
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
                                ens={activity.displayInfo?.ensHandle || undefined}
                            />
                        </ClickableArea>
                    </div>
                    <ClickableArea className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
                            <span className="flex h-[22px] items-center whitespace-nowrap rounded-lg border border-main px-2 font-normal leading-[22px] text-lightMain">
                                {actionLabel}
                            </span>
                            {isReversed ? (
                                <span className="flex items-center gap-0.5 whitespace-nowrap">
                                    <span className={fromIsLong ? 'text-success' : 'text-fail'}>
                                        {fromIsLong ? t`Long` : t`Short`}
                                    </span>
                                    <span className="text-main">→</span>
                                    <span className={toIsLong ? 'text-success' : 'text-fail'}>
                                        {leverage ? `${leverage}x ` : ''}
                                        {toIsLong ? t`Long` : t`Short`}
                                    </span>
                                </span>
                            ) : (
                                <span className={classNames(isLong ? 'text-success' : 'text-fail')}>
                                    {leverage ? `${leverage}x ` : ''}
                                    {directionLabel}
                                </span>
                            )}
                            <span className="flex items-center gap-1 rounded-lg bg-bg px-2 py-1">
                                <Image
                                    src={logoUrl}
                                    alt={coinName}
                                    className="size-4 rounded-full"
                                    width={16}
                                    height={16}
                                    style={{ background: resolvePerpsMarketIconBackground(activity.coin) }}
                                />
                                <span className="text-lightMain">{coinName}</span>
                            </span>
                            <span className="text-lightMain">
                                <Trans>worth</Trans> {formatTokenUSD(activity.notional)} <Trans>at</Trans>{' '}
                                {formatPrice(activity.avg_px)}
                            </span>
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
