'use client';

import ExchangeIcon from '@dimensiondev/assets/exchange.svg';
import { Source } from '@dimensiondev/enums';
import { useHover } from '@dimensiondev/hooks/useHover';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { useDisableScrollRestore } from '@dimensiondev/ui/DisableScrollRestore';
import { EnsName } from '@dimensiondev/ui/EnsName';
import { ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { formatAddress, formatTokenAmount } from '@dimensiondev/web3/utils';
import { Trans } from '@lingui/react/macro';
import { BigNumber } from 'bignumber.js';
import { motion } from 'framer-motion';
import { first, isUndefined } from 'lodash-es';
import { memo, useRef } from 'react';
import type { Address } from 'viem';

import { Avatar } from '#/components/Avatar.js';
import { ChainIcon } from '#/components/ChainIcon.js';
import { FeedFollowSource } from '#/components/FeedFollowSource.js';
import { Image } from '#/components/Image.js';
import { Link } from '#/components/Link.js';
import { SwapActions } from '#/components/Swap/SwapActions.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import { WalletBaseMoreAction } from '#/components/WalletBaseMoreAction.js';
import { useRouter } from '#/esm/navigation.js';
import { getEnsNameFromDisplayInfo } from '#/helpers/getEnsNameFromDisplayInfo.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { getWalletProfileAvatar } from '#/helpers/getWalletProfileAvatar.js';
import { isCrossChainSwap } from '#/helpers/isCrossChainSwap.js';
import { resolveTokenPageUrl } from '#/helpers/resolveTokenPageUrl.js';
import { resolveTxPageUrl } from '#/helpers/resolveTxPageUrl.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useDefiUnitedBadge } from '#/hooks/useDefiUnitedBadge.js';
import { captureSwapEvent } from '#/providers/telemetry/captureSwapEvent.js';
import type { SwapActivity } from '#/providers/types/Firefly.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

interface SwapActivityItemProps {
    activity: SwapActivity;
    listKey?: string;
    index?: number;
}

export const SwapActivityItem = memo<SwapActivityItemProps>(function SwapActivityItem({ activity, listKey, index }) {
    const setScrollIndex = useGlobalState.use.setScrollIndex();
    const router = useRouter();
    const addressName = formatAddress(activity.owner, 4);
    const profileUrl = getProfileUrl({ source: Source.Wallet, profileId: activity.owner });

    const detailUrl = resolveTxPageUrl(activity.hash, activity.chain_id, activity);
    const disableScrollRestore = useDisableScrollRestore();
    const ensHandle = getEnsNameFromDisplayInfo(activity, activity.owner);
    const isCrossChain = isCrossChainSwap(activity);
    const { data: defiUnitedTier } = useDefiUnitedBadge(activity.owner);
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

                if (detailUrl) {
                    captureSwapEvent(EventId.EVENT_SWAP_DETAIL_CLICK);
                    router.push(detailUrl);
                }
            }}
            onMouseEnter={() => {
                if (detailUrl) router.prefetch(detailUrl);
            }}
            className="flex cursor-pointer flex-col border-b border-line px-4 py-3"
        >
            {activity.followingSources?.length ? <FeedFollowSource source={first(activity.followingSources)} /> : null}
            <div className="flex gap-x-3">
                <div>
                    <Link href={profileUrl} onClick={stopPropagation}>
                        <Avatar
                            alt={activity.owner}
                            className="size-10 rounded-full"
                            src={
                                getWalletProfileAvatar(activity.displayInfo) ??
                                getStampAvatarByProfileId(Source.Wallet, activity.owner)
                            }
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
                                {ensHandle ? <EnsName ens={ensHandle} /> : addressName}
                            </Link>
                            {ensHandle ? (
                                <Link href={profileUrl} className="ml-2 max-md:hidden" onClick={stopPropagation}>
                                    {addressName}
                                </Link>
                            ) : null}
                            {defiUnitedTier ? (
                                <DefiUnitedBadge
                                    tier={defiUnitedTier.tier}
                                    symbol={defiUnitedTier.symbol}
                                    amount={defiUnitedTier.amount}
                                    className="shrink-0"
                                />
                            ) : null}
                            {activity.timestamp ? (
                                <span className="whitespace-nowrap pl-1">
                                    · <TimestampFormatter time={Number(activity.timestamp) * 1000} /> ·
                                </span>
                            ) : null}
                            <ChainIcon chainId={activity.chain_id} size={15} />
                        </div>

                        <ClickableArea className="shrink-0">
                            <WalletBaseMoreAction address={activity.owner as Address} ens={ensHandle} />
                        </ClickableArea>
                    </div>
                    {activity.dex_name || activity.router_address ? (
                        <div className="mb-2 flex items-center gap-x-2">
                            <Trans>
                                <div className="flex items-center gap-x-1 rounded-lg border border-main px-2 text-main">
                                    <ExchangeIcon className="size-3" />
                                    <span className="text-medium leading-6">
                                        {isCrossChain ? <Trans>Bridged</Trans> : <Trans>Swapped</Trans>}
                                    </span>
                                </div>
                                <span>on</span>
                                {activity.dex_logo ? (
                                    <Image
                                        src={activity.dex_logo}
                                        alt={activity.dex_name}
                                        className="size-4 rounded-full"
                                        width={16}
                                        height={16}
                                    />
                                ) : null}

                                <span className="text-[14px] font-semibold leading-[18px]">
                                    {activity.dex_name || formatAddress(activity.router_address, 4)}
                                </span>
                            </Trans>
                        </div>
                    ) : null}
                    <ClickableArea className="flex flex-col gap-2">
                        {activity.from_token?.symbol ? (
                            <Link
                                href={resolveTokenPageUrl({
                                    identity: activity.from_token.symbol,
                                    chainId: activity.chain_id,
                                    trader: activity.owner,
                                    traderName: ensHandle,
                                    address: activity.from_token.address,
                                })}
                                className="flex items-center gap-2 rounded-lg bg-bg p-2"
                                onClick={stopPropagation}
                            >
                                <TokenIcon
                                    icon={activity.from_token.logo}
                                    address={activity.from_token.address}
                                    alt={activity.from_token.symbol}
                                    name={activity.from_token.symbol}
                                    disableBadge
                                    size={32}
                                />
                                <div className="flex flex-1 flex-col">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-lightMain">
                                            {activity.from_token?.name}
                                        </span>
                                        {activity.from_token?.amount_num ? (
                                            <span>
                                                -{' '}
                                                {formatTokenAmount(activity.from_token?.amount_num, {
                                                    roundingMode: BigNumber.ROUND_HALF_UP,
                                                })}
                                            </span>
                                        ) : null}
                                    </div>

                                    <div className="flex items-center justify-between text-second">
                                        <span className="text-xs text-second">{activity.from_token?.symbol}</span>
                                        <span>{formatTokenUSD(activity.from_token?.amount_usd)}</span>
                                    </div>
                                </div>
                            </Link>
                        ) : null}
                        {activity.to_token?.symbol ? (
                            <Link
                                href={resolveTokenPageUrl({
                                    identity: activity.to_token.symbol,
                                    chainId: activity.chain_id,
                                    trader: activity.owner,
                                    traderName: ensHandle,
                                    address: activity.to_token.address,
                                })}
                                className="flex items-center gap-2 rounded-lg bg-bg p-2"
                                onClick={stopPropagation}
                            >
                                <TokenIcon
                                    icon={activity.to_token.logo}
                                    address={activity.to_token.address}
                                    alt={activity.to_token.symbol}
                                    name={activity.to_token.symbol}
                                    disableBadge
                                    size={32}
                                />
                                <div className="flex flex-1 flex-col">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-lightMain">
                                            {activity.to_token?.name}
                                        </span>
                                        {activity.to_token?.amount_num ? (
                                            <span className="text-success">
                                                +{' '}
                                                {formatTokenAmount(activity.to_token?.amount_num, {
                                                    roundingMode: BigNumber.ROUND_HALF_UP,
                                                })}
                                            </span>
                                        ) : null}
                                    </div>

                                    <div className="flex items-center justify-between text-second">
                                        <span className="text-xs text-second">{activity.to_token?.symbol}</span>
                                        <span>{formatTokenUSD(activity.to_token?.amount_usd)}</span>
                                    </div>
                                </div>
                            </Link>
                        ) : null}

                        <ShareButtonWithAnimationContext value={isHovered}>
                            <SwapActions activity={activity} />
                        </ShareButtonWithAnimationContext>
                    </ClickableArea>
                </div>
            </div>
        </motion.article>
    );
});
