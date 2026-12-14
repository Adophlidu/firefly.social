'use client';

import { useRouter } from '@bprogress/next';
import FireflyMonochromeIcon from '@dimensiondev/assets/firefly-monochrome.svg';
import { ARTICLE_LIKE_NOTIFICATION_TYPES } from '@dimensiondev/constants/computed';
import { NotificationType, Source } from '@dimensiondev/enums';
import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { TextOverflowTooltip } from '@dimensiondev/ui/TextOverflowTooltip';
import { cn } from '@dimensiondev/utils/cn';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Select, Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo, useCallback, useMemo } from 'react';

import { ActivityCellSnapshotAction } from '#/components/ActivityCell/Snapshot/ActivityCellSnapshotAction.js';
import { ArticleBody } from '#/components/Article/ArticleBody.js';
import { Link } from '#/components/Link.js';
import { PredictionActivityBody } from '#/components/Prediction/PredictionActivityBody.js';
import { SnapshotBody } from '#/components/Snapshot/SnapshotBody.js';
import { SnapshotFallbackContent } from '#/components/Snapshot/SnapshotFallbackContent.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { formatArticleFromNotification } from '#/helpers/formatArticleFromNotification.js';
import { type FireflyPolymarketActivity, formatPolymarketFromFirefly } from '#/helpers/formatPolymarketFromFirefly.js';
import { formatSnapshotChoice } from '#/helpers/formatSnapshotChoice.js';
import { formatSnapshotActivityFromNotification } from '#/helpers/formatSnapshotFromNotification.js';
import { getArticleUrl } from '#/helpers/getArticleUrl.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import type { SnapshotActivity } from '#/providers/snapshot/type.js';
import type { FireflyNotificationUser, UnifiedNotification } from '#/providers/types/Firefly.js';

interface UnifiedNotificationItemProps {
    notification: UnifiedNotification;
}

interface UnifiedNotificationBaseProps {
    /** Absent on system rows (no actor avatar). */
    user?: UnifiedNotification['data']['user'];
    /** Additional likers on an aggregated row; the first 3 avatars overlap. */
    users?: FireflyNotificationUser[];
    timestamp: number;
    title: React.ReactNode;
    children?: React.ReactNode;
    onClick?: () => void;
    isClickable?: boolean;
    /** Wraps the avatar in a profile link when provided. */
    userLink?: string | null;
    /** Gutter icon; defaults to the like icon this row layout was built for. */
    icon?: React.ReactNode;
    /** Source badge shown instead of the Firefly mark (e.g. per-platform quote rows). */
    sourceIcon?: React.ReactNode;
}

interface LikeNotificationTitleProps {
    userName: string;
    /** Present when consecutive likers of the same content were aggregated. */
    users?: FireflyNotificationUser[];
    itemType: 'article' | 'betActivity' | 'daoActivity';
}

/** A Firefly account name linking to its profile. */
export function FireflyUserName({ user }: { user: FireflyNotificationUser }) {
    const name = user.display_name || user.account_id;
    return (
        <Link
            href={getProfileUrl({ source: Source.Firefly, profileId: user.account_id })}
            className="font-bold hover:underline"
        >
            {name}
        </Link>
    );
}

function LikeNotificationTitle({ userName, users, itemType }: LikeNotificationTitleProps) {
    // Aggregated rows (several likers of one content merged within a page)
    // render "A and B liked your X" / "A, B and N others liked your X".
    const reactors = users ?? [];
    if (reactors.length === 2) {
        return (
            <Trans>
                <FireflyUserName user={reactors[0]} /> and <FireflyUserName user={reactors[1]} /> liked your{' '}
                <strong>
                    <Select
                        value={itemType}
                        _article="article"
                        _betActivity="bet activity"
                        _daoActivity="DAO activity"
                        other="content"
                    />
                </strong>
            </Trans>
        );
    }
    if (reactors.length > 2) {
        return (
            <Trans>
                <FireflyUserName user={reactors[0]} />, <FireflyUserName user={reactors[1]} /> and {reactors.length - 2}{' '}
                others liked your{' '}
                <strong>
                    <Select
                        value={itemType}
                        _article="article"
                        _betActivity="bet activity"
                        _daoActivity="DAO activity"
                        other="content"
                    />
                </strong>
            </Trans>
        );
    }
    return (
        <Trans>
            <span className="font-bold">{userName}</span> liked your{' '}
            <strong>
                <Select
                    value={itemType}
                    _article="article"
                    _betActivity="bet activity"
                    _daoActivity="DAO activity"
                    other="content"
                />
            </strong>
        </Trans>
    );
}

export function UnifiedNotificationBase({
    user,
    users,
    timestamp,
    title,
    children,
    onClick,
    isClickable = true,
    userLink,
    icon,
    sourceIcon,
}: UnifiedNotificationBaseProps) {
    const avatar = user?.avatar ? (
        <Avatar src={user.avatar} size={40} alt={user.account_id || user.display_name || ''} />
    ) : null;

    // The overlapped stack matches the social rows' AvatarGroup (-ml-2.5 + z index).
    const stackUsers = users && users.length > 1 ? users.filter((item) => !!item?.avatar).slice(0, 3) : null;

    return (
        <motion.div
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={cn('border-b border-secondaryLine px-4 py-3 dark:border-line', {
                'cursor-pointer hover:bg-bg': isClickable,
            })}
            onClick={isClickable ? onClick : undefined}
        >
            <div className="flex justify-between">
                <div className="flex max-w-full flex-1 items-start gap-4">
                    <div className="flex h-10 items-center">
                        {icon ?? <HeartIcon className="text-secondary" width={24} height={24} />}
                    </div>
                    <div className="max-w-[calc(100%-40px)] flex-1">
                        <div className="flex flex-1 items-center justify-between">
                            {stackUsers ? (
                                <div className="flex items-center">
                                    {stackUsers.map((stackUser, index) => (
                                        <span
                                            key={stackUser.account_id || String(stackUser._id ?? index)}
                                            className={cn('relative inline-flex items-center', {
                                                '-ml-2.5': index > 0,
                                            })}
                                            style={{ zIndex: stackUsers.length - index }}
                                        >
                                            {index === 0 && userLink ? (
                                                <Link href={userLink} onClick={stopPropagation}>
                                                    <Avatar
                                                        src={stackUser.avatar}
                                                        size={40}
                                                        alt={stackUser.account_id || stackUser.display_name || ''}
                                                    />
                                                </Link>
                                            ) : (
                                                <Avatar
                                                    src={stackUser.avatar}
                                                    size={40}
                                                    alt={stackUser.account_id || stackUser.display_name || ''}
                                                />
                                            )}
                                        </span>
                                    ))}
                                </div>
                            ) : avatar && userLink ? (
                                <Link href={userLink} onClick={stopPropagation}>
                                    {avatar}
                                </Link>
                            ) : (
                                avatar
                            )}
                            <div className="flex items-center space-x-2">
                                {sourceIcon ?? (
                                    <FireflyMonochromeIcon
                                        fontSize={15}
                                        width={15}
                                        height={15}
                                        className="inline shrink-0 text-second"
                                    />
                                )}
                                <span className="text-xs leading-4 text-secondary">
                                    <TimestampFormatter time={timestamp} />
                                </span>
                            </div>
                        </div>
                        <div className="mt-2 flex min-w-0 items-center gap-[0.2em] whitespace-nowrap text-medium">
                            {title}
                        </div>
                        {children}
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

interface ArticleLikeNotificationProps {
    notification: UnifiedNotification;
}

function ArticleLikeNotification({ notification }: ArticleLikeNotificationProps) {
    const router = useRouter();
    const user = notification.data.user;
    const users = notification.data.users;
    const data = notification.data;

    const userName = user?.display_name;

    const article = useMemo(() => {
        return formatArticleFromNotification(data);
    }, [data]);

    const handleClick = useCallback(() => {
        router.push(getArticleUrl(article));
    }, [article, router]);

    if (!userName) return null;

    return (
        <UnifiedNotificationBase
            user={user}
            users={users}
            timestamp={notification.timestamp}
            title={<LikeNotificationTitle userName={userName} users={users} itemType="article" />}
            onClick={handleClick}
        >
            <div className="mt-2">
                <ArticleBody article={article} cover={undefined} onClick={handleClick} />
            </div>
        </UnifiedNotificationBase>
    );
}

interface BetLikeNotificationProps {
    notification: UnifiedNotification;
}

function BetLikeNotification({ notification }: BetLikeNotificationProps) {
    const user = notification.data.user;
    const users = notification.data.users;
    const data = notification.data;
    const userName = user?.display_name;

    const betActivity = useMemo(() => {
        // v2 like_bets rows carry the bets feed record server-side (unique
        // tx-hash match); the v1 shape carries the parsed fields inline.
        if (data.bets) return formatPolymarketFromFirefly(data.bets as FireflyPolymarketActivity);
        if (data?.transactionHash && data?.eventSlug) {
            return formatPolymarketFromFirefly(data as FireflyPolymarketActivity);
        }
        return null;
    }, [data]);

    if (!userName) return null;

    return (
        <UnifiedNotificationBase
            user={user}
            users={users}
            timestamp={notification.timestamp}
            title={<LikeNotificationTitle userName={userName} users={users} itemType="betActivity" />}
            isClickable={false}
        >
            {betActivity ? (
                <div className="mt-2 min-w-0 flex-1 overflow-hidden">
                    <PredictionActivityBody activity={betActivity} />
                </div>
            ) : null}
        </UnifiedNotificationBase>
    );
}

interface DAOLikeNotificationProps {
    notification: UnifiedNotification;
}

function DAOLikeNotification({ notification }: DAOLikeNotificationProps) {
    const user = notification.data.user;
    const users = notification.data.users;
    const data = notification.data;
    const userName = user?.display_name;

    const daoActivity = useMemo<SnapshotActivity | null>(() => {
        return formatSnapshotActivityFromNotification(data);
    }, [data]);

    if (!userName || !daoActivity) return null;

    const label = daoActivity.proposal
        ? formatSnapshotChoice(daoActivity.choice, daoActivity.proposal?.type, daoActivity.proposal?.choices)
        : null;

    return (
        <UnifiedNotificationBase
            user={user}
            users={users}
            timestamp={notification.timestamp}
            title={<LikeNotificationTitle userName={userName} users={users} itemType="daoActivity" />}
            isClickable={false}
        >
            <div className="mt-2">
                <ActivityCellSnapshotAction>
                    <TextOverflowTooltip className="max-sm:block" placement="top-start" content={label}>
                        <span className="truncate">{label}</span>
                    </TextOverflowTooltip>
                </ActivityCellSnapshotAction>
            </div>
            <div className="mt-2 min-w-0 flex-1 overflow-hidden">
                {daoActivity.proposal ? (
                    <div>
                        <SnapshotBody activity={daoActivity} snapshot={daoActivity.proposal} showVote={false} />
                    </div>
                ) : (
                    <SnapshotFallbackContent {...daoActivity.fallback_content} />
                )}
            </div>
        </UnifiedNotificationBase>
    );
}

export const UnifiedNotificationItem = memo<UnifiedNotificationItemProps>(function UnifiedNotificationItem({
    notification,
}) {
    const isArticleNotification = ARTICLE_LIKE_NOTIFICATION_TYPES.includes(notification.type as NotificationType);
    if (isArticleNotification) return <ArticleLikeNotification notification={notification} />;

    switch (notification.type) {
        case NotificationType.LikeBets:
            return <BetLikeNotification notification={notification} />;
        case NotificationType.LikeDAO:
            return <DAOLikeNotification notification={notification} />;
        case NotificationType.LikeSwap:
        // Swap likes are dispatched to SwapLikeNotificationItem in
        // getNotificationItemContent before reaching here; kept for exhaustiveness.
        case NotificationType.Act:
        case NotificationType.Comment:
        case NotificationType.Copy:
        case NotificationType.Follow:
        case NotificationType.LikeLimo:
        case NotificationType.LikeMatters:
        case NotificationType.LikeMirror:
        case NotificationType.LikeParagraph:
        case NotificationType.Mention:
        case NotificationType.Mirror:
        case NotificationType.PerpsFilled:
        case NotificationType.PerpsLiquidated:
        case NotificationType.PerpsNearLiq:
        case NotificationType.PerpsSl:
        case NotificationType.PerpsTp:
        case NotificationType.Announcement:
        case NotificationType.Quote:
        case NotificationType.Reaction:
        case NotificationType.Schedule:
        case NotificationType.Tips:
        // Reward notifications are dispatched to PolymarketRewardNotificationItem
        // in getNotificationItemContent before reaching here; kept for exhaustiveness.
        case NotificationType.PredictionReward:
            return null;
        default:
            safeUnreachable(notification.type);
            return null;
    }
});
