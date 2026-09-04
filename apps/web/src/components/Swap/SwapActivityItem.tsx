'use client';

import { useRouter } from '@bprogress/next';
import { Source } from '@dimensiondev/enums';
import { useHover } from '@dimensiondev/hooks/useHover';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ChainIcon } from '@dimensiondev/ui/ChainIcon';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { useDisableScrollRestore } from '@dimensiondev/ui/DisableScrollRestore';
import { EnsName } from '@dimensiondev/ui/EnsName';
import { ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { formatAddress, formatTokenAmount } from '@dimensiondev/web3/utils';
import { BigNumber } from 'bignumber.js';
import { motion } from 'framer-motion';
import { first, isUndefined } from 'lodash-es';
import { memo, useRef } from 'react';
import type { Address } from 'viem';

import { FeedFollowSource } from '#/components/FeedFollowSource.js';
import { Link } from '#/components/Link.js';
import { SwapActions } from '#/components/Swap/SwapActions.js';
import { SwapActivityHeader } from '#/components/Swap/SwapActivityHeader.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { WalletBaseMoreAction } from '#/components/WalletBaseMoreAction.js';
import { getEnsNameFromDisplayInfo } from '#/helpers/getEnsNameFromDisplayInfo.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { getWalletProfileAvatar } from '#/helpers/getWalletProfileAvatar.js';
import {
    getSafeSwapDisplayLabel,
    getSwapTokenAddress,
    getSwapTokenIdentity,
    resolveRenderableSwapActivityPresentation,
    type SwapActivitySurface,
} from '#/helpers/resolveSwapActivityPresentation.js';
import { resolveTokenPageUrl } from '#/helpers/resolveTokenPageUrl.js';
import { resolveTxPageUrl } from '#/helpers/resolveTxPageUrl.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useDefiUnitedBadge } from '#/hooks/useDefiUnitedBadge.js';
import { captureSwapEvent } from '#/providers/telemetry/captureSwapEvent.js';
import type { SwapActivity, SwapToken } from '#/providers/types/Firefly.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

interface SwapActivityItemProps {
    activity: SwapActivity;
    listKey?: string;
    index?: number;
    surface?: Extract<SwapActivitySurface, 'feed' | 'token'>;
    tokenChainId?: number;
    tokenAddress?: string;
}

type SwapTokenCardMode = 'pay' | 'receive' | 'market';

interface SwapTokenCardProps {
    token: SwapToken | null | undefined;
    chainId: number;
    owner: string;
    traderName?: string;
    mode: SwapTokenCardMode;
}

function parseFiniteNumber(value: string | null | undefined) {
    if (value === null || value === undefined || value === '') return null;
    const result = Number(value);
    return Number.isFinite(result) ? result : null;
}

function formatPercentageChange(value: number) {
    const sign = value > 0 ? '+' : value < 0 ? '-' : '';
    const formatted = Math.abs(value)
        .toFixed(2)
        .replace(/\.00$/, '')
        .replace(/(\.\d)0$/, '$1');
    return `${sign}${formatted}%`;
}

function SwapTokenCard({ token, chainId, owner, traderName, mode }: SwapTokenCardProps) {
    if (!token) return null;

    const symbol = getSafeSwapDisplayLabel(token.symbol);
    const name = getSafeSwapDisplayLabel(token.name) ?? symbol;
    const address = getSwapTokenAddress(token);
    const identity = getSwapTokenIdentity(token);
    if (!identity) return null;

    const price = parseFiniteNumber(token.price);
    const priceChange = parseFiniteNumber(token.price_change_24h);
    const isMarketCard = mode === 'market';

    return (
        <Link
            href={resolveTokenPageUrl({
                identity,
                chainId,
                trader: owner,
                traderName,
                address,
            })}
            className="flex items-center gap-2 rounded-lg bg-bg p-3"
            onClick={stopPropagation}
        >
            <TokenIcon
                icon={token.logo ?? undefined}
                address={address}
                alt={symbol ?? ''}
                name={symbol ?? name ?? undefined}
                disableBadge
                size={32}
            />
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center justify-between gap-2">
                    <span
                        className={classNames('min-w-0 truncate text-base leading-5 text-lightMain', {
                            'font-semibold': isMarketCard,
                            'font-medium': !isMarketCard,
                        })}
                    >
                        {name ?? '—'}
                    </span>
                    {isMarketCard ? (
                        <span className="shrink-0 text-base font-semibold leading-5 text-lightMain">
                            {price === null ? '--' : formatTokenUSD(price)}
                        </span>
                    ) : token.amount_num ? (
                        <span
                            className={classNames('shrink-0 text-base font-semibold leading-5', {
                                'text-success': mode === 'receive',
                            })}
                        >
                            {mode === 'pay' ? '- ' : '+ '}
                            {formatTokenAmount(token.amount_num, { roundingMode: BigNumber.ROUND_HALF_UP })}
                        </span>
                    ) : null}
                </div>

                <div className="flex items-center justify-between gap-2 text-sm leading-[18px] text-second">
                    <span className="min-w-0 truncate">{symbol ?? '—'}</span>
                    {isMarketCard ? (
                        <span
                            className={classNames('shrink-0 font-medium', {
                                'text-success': priceChange !== null && priceChange >= 0,
                                'text-danger': priceChange !== null && priceChange < 0,
                            })}
                        >
                            {priceChange === null ? '--' : formatPercentageChange(priceChange)}
                        </span>
                    ) : (
                        <span className="shrink-0">{formatTokenUSD(token.amount_usd)}</span>
                    )}
                </div>
            </div>
        </Link>
    );
}

export const SwapActivityItem = memo<SwapActivityItemProps>(function SwapActivityItem({
    activity,
    listKey,
    index,
    surface = 'feed',
    tokenChainId,
    tokenAddress,
}) {
    const setScrollIndex = useGlobalState.use.setScrollIndex();
    const router = useRouter();
    const addressName = formatAddress(activity.owner, 4);
    const profileUrl = getProfileUrl({ source: Source.Wallet, profileId: activity.owner });

    const detailUrl = resolveTxPageUrl(activity.hash, activity.chain_id, activity);
    const disableScrollRestore = useDisableScrollRestore();
    const ensHandle = getEnsNameFromDisplayInfo(activity, activity.owner);
    const presentation = resolveRenderableSwapActivityPresentation(activity, {
        surface,
        chainId: tokenChainId,
        tokenAddress,
    });
    const { data: defiUnitedTier } = useDefiUnitedBadge(activity.owner);
    const root = useRef(null!);
    const isHovered = useHover(root);

    if (!presentation) return null;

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
                    <SwapActivityHeader activity={activity} presentation={presentation} className="mb-2" />
                    <ClickableArea className="flex flex-col gap-2">
                        {presentation.cardMode === 'target' ? (
                            <SwapTokenCard
                                token={presentation.targetToken}
                                chainId={presentation.targetChainId}
                                owner={activity.owner}
                                traderName={ensHandle}
                                mode="market"
                            />
                        ) : presentation.cardMode === 'both' ? (
                            <>
                                <SwapTokenCard
                                    token={activity.from_token}
                                    chainId={activity.chain_id}
                                    owner={activity.owner}
                                    traderName={ensHandle}
                                    mode="pay"
                                />
                                <SwapTokenCard
                                    token={activity.to_token}
                                    chainId={activity.to_chain_id ?? activity.chain_id}
                                    owner={activity.owner}
                                    traderName={ensHandle}
                                    mode="receive"
                                />
                            </>
                        ) : null}

                        <ShareButtonWithAnimationContext value={isHovered}>
                            <SwapActions activity={activity} showTrade={presentation.showTrade} />
                        </ShareButtonWithAnimationContext>
                    </ClickableArea>
                </div>
            </div>
        </motion.article>
    );
});
