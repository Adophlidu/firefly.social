import { Source, WalletProfileCategory } from '@dimensiondev/enums';
import { useHover } from '@dimensiondev/hooks/useHover';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { EnsName } from '@dimensiondev/ui/EnsName';
import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';
import { ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { formatAddress } from '@dimensiondev/web3/utils';
import { first } from 'lodash-es';
import { memo, useCallback, useRef } from 'react';
import type { Address } from 'viem';

import { FeedFollowSource } from '#/components/FeedFollowSource.js';
import { Link } from '#/components/Link.js';
import { PredictionActivityAction } from '#/components/Prediction/PredictionActivityAction.js';
import { PredictionActivityBody } from '#/components/Prediction/PredictionActivityBody.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { WalletBaseMoreAction } from '#/components/WalletBaseMoreAction.js';
import { getEnsNameFromDisplayInfo } from '#/helpers/getEnsNameFromDisplayInfo.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getWalletProfileAvatar } from '#/helpers/getWalletProfileAvatar.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useDefiUnitedBadge } from '#/hooks/useDefiUnitedBadge.js';
import { useIsMyRelatedProfile } from '#/hooks/useIsMyRelatedProfile.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

interface PredictionActivityItemProps {
    activity: BetsActivity;
    onLinkClick?: () => void;
}

export const PredictionActivityItem = memo<PredictionActivityItemProps>(function PredictionActivityItem({
    activity,
    onLinkClick,
}) {
    const walletAddress = activity.wallet || activity.proxyWallet || activity.owner || '';
    const isMyProfile = useIsMyRelatedProfile(Source.Wallet, walletAddress);

    const addressName = walletAddress ? formatAddress(walletAddress, 4) : '';
    const profileUrl = walletAddress
        ? getProfileUrl({ source: Source.Wallet, profileId: walletAddress }, WalletProfileCategory.Prediction)
        : '';
    const ensName = getEnsNameFromDisplayInfo(activity, walletAddress);
    const { data: defiUnitedTier } = useDefiUnitedBadge(walletAddress);
    const root = useRef(null!);
    const isHover = useHover(root);

    const wrapper = useCallback(
        (children: React.ReactNode) => (
            <Link
                href={
                    activity.topicId
                        ? RouteResolver.betsEventDetail(activity.platform, activity.topicId, {
                              multiple: activity.isMutil === 1,
                          })
                        : activity.url
                }
                onClick={onLinkClick}
            >
                {children}
            </Link>
        ),
        [activity.platform, activity.topicId, activity.isMutil, activity.url, onLinkClick],
    );

    return (
        <div className="border-b border-line px-4 py-3" ref={root}>
            <ShareButtonWithAnimationContext value={isHover}>
                {activity.followingSources?.length ? (
                    <FeedFollowSource source={first(activity.followingSources)} />
                ) : null}
                <div className="flex gap-x-3">
                    <div>
                        {profileUrl ? (
                            <Link href={profileUrl}>
                                <Avatar
                                    alt={walletAddress}
                                    className="size-10 rounded-full"
                                    src={getWalletProfileAvatar(activity.displayInfo)}
                                    size={40}
                                />
                            </Link>
                        ) : (
                            <Avatar
                                alt={walletAddress}
                                className="size-10 rounded-full"
                                src={getWalletProfileAvatar(activity.displayInfo)}
                                size={40}
                            />
                        )}
                    </div>
                    <div className="min-w-0 flex-1 overflow-hidden">
                        <div className="flex items-center gap-x-1 text-medium text-second">
                            {profileUrl ? (
                                <Link href={profileUrl} className="min-w-0 truncate font-bold text-lightMain">
                                    {ensName ? <EnsName ens={ensName} /> : addressName}
                                </Link>
                            ) : (
                                <span className="min-w-0 truncate font-bold text-lightMain">
                                    {ensName ? <EnsName ens={ensName} /> : addressName}
                                </span>
                            )}
                            {ensName ? (
                                profileUrl ? (
                                    <Link href={profileUrl} className="ml-2 max-md:hidden">
                                        {addressName}
                                    </Link>
                                ) : (
                                    <span className="ml-2 max-md:hidden">{addressName}</span>
                                )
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
                                    · <TimestampFormatter time={activity.timestamp * 1000} /> ·
                                </span>
                            ) : null}
                            <PredictionPlatformIcon
                                platform={activity.platform}
                                size={15}
                                className="mr-auto shrink-0"
                            />
                            {isMyProfile || !walletAddress ? null : (
                                <WalletBaseMoreAction address={walletAddress as Address} ens={ensName} />
                            )}
                        </div>
                        <PredictionActivityBody activity={activity} wrapper={wrapper} />

                        <PredictionActivityAction activity={activity} />
                    </div>
                </div>
            </ShareButtonWithAnimationContext>
        </div>
    );
});
