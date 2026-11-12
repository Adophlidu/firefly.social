'use client';

import { useRouter } from '@bprogress/next';
import { NotificationType, Source } from '@dimensiondev/enums';
import { CollapsedContent } from '@dimensiondev/ui/CollapsedContent';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Select, Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { first, uniqBy } from 'lodash-es';
import { memo, useCallback, useMemo } from 'react';

import { MoreAction } from '#/components/Actions/More.js';
import { PostActions } from '#/components/Actions/PostActions.js';
import { AvatarGroup } from '#/components/AvatarGroup.js';
import { Link } from '#/components/Link.js';
import { NotificationPostBody } from '#/components/Notification/NotificationPostBody.js';
import { NotificationProfiles } from '#/components/Notification/NotificationProfiles.js';
import { ProfileLink } from '#/components/Notification/ProfileLink.js';
import { Quote } from '#/components/Posts/Quote.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { getPostUrl } from '#/helpers/getPostUrl.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { toProfileId } from '#/helpers/isSameProfile.js';
import { resolveNotificationIcon } from '#/helpers/resolveNotificationIcon.js';
import { isProfileMuted } from '#/hooks/useIsProfileMuted.js';
import type { ScheduleNotification, TipsNotification, UnifiedNotification } from '#/providers/types/Firefly.js';
import type { Notification } from '#/providers/types/SocialMedia.js';

interface NotificationItemProps {
    notification: Exclude<Notification, TipsNotification | ScheduleNotification | UnifiedNotification>;
}

export const NotificationItem = memo<NotificationItemProps>(function NotificationItem({ notification }) {
    const router = useRouter();
    const Icon = resolveNotificationIcon(notification.type);

    const notificationView = useMemo(() => {
        const type = notification.type;
        switch (type) {
            case NotificationType.Reaction: {
                const profiles = notification.reactors;

                const firstReactor = first(notification.reactors);
                const title =
                    firstReactor && notification.post?.type ? (
                        <Trans>
                            <NotificationProfiles profiles={notification.reactors} /> <span>liked your </span>
                            <strong>
                                <Select
                                    value={notification.post.type}
                                    _Post="post"
                                    _Comment="comment"
                                    _Quote="quote"
                                    _Mirror="repost"
                                    other="post"
                                />
                            </strong>
                        </Trans>
                    ) : undefined;

                const content = !notification.post ? undefined : isProfileMuted(notification.post.author) ? (
                    <CollapsedContent authorMuted isQuote={false} />
                ) : (
                    <Quote className="bg-bg" post={notification.post} disableAnimate />
                );

                const actions = null;

                const reactor = notification.reactors.length > 1 ? undefined : first(notification.reactors);
                const moreAction = reactor ? <MoreAction source={notification.source} author={reactor} /> : null;

                const clickUrl = notification.post ? getPostUrl(notification.post) : undefined;

                return { profiles, title, content, actions, moreAction, clickUrl };
            }
            case NotificationType.Quote: {
                const profiles = notification.quote ? [notification.quote.author] : undefined;

                const title = notification.quote?.quoteOn?.type ? (
                    <Trans>
                        <ProfileLink profile={notification.quote.author} /> quoted your{' '}
                        <strong>
                            <Select
                                value={notification.quote.quoteOn.type}
                                _Post="post"
                                _Comment="comment"
                                _Quote="quote"
                                _Mirror="repost"
                                other="post"
                            />
                        </strong>
                    </Trans>
                ) : undefined;

                const content =
                    !notification.quote || !notification.post ? null : isProfileMuted(notification.post.author) ? (
                        <CollapsedContent authorMuted isQuote={false} />
                    ) : (
                        <div
                            className="mt-1 cursor-pointer"
                            onClick={(event) => {
                                event.stopPropagation();
                                const selection = window.getSelection();
                                if (selection && selection.toString().length !== 0) return;
                                router.push(getPostUrl(notification.quote));
                            }}
                        >
                            <NotificationPostBody post={notification.quote} />
                            <Quote className="bg-bg" post={notification.post} disableAnimate />
                        </div>
                    );

                const actions =
                    !notification.quote || isProfileMuted(notification.quote.author) ? null : (
                        <PostActions post={notification.quote} disablePadding />
                    );

                const moreActionPost = [Source.Bsky, Source.Farcaster, Source.Lens].includes(notification.source)
                    ? notification.quote
                    : notification.post;
                const moreAction = !moreActionPost ? null : (
                    <MoreAction source={moreActionPost.source} author={moreActionPost.author} post={moreActionPost} />
                );

                const clickUrl = notification.quote ? getPostUrl(notification.quote) : undefined;

                return { profiles, title, content, actions, moreAction, clickUrl };
            }
            case NotificationType.Follow: {
                const profiles = notification.followers;

                const title = notification.followers.length ? (
                    <Trans>
                        <NotificationProfiles profiles={notification.followers} />
                        <span> followed you</span>
                    </Trans>
                ) : undefined;

                const content = null;
                const actions = null;

                const follower = notification.followers.length > 1 ? undefined : first(notification.followers);
                const moreAction = follower ? <MoreAction source={notification.source} author={follower} /> : null;

                const singleFollower = notification.followers.length === 1 ? first(notification.followers) : undefined;
                const clickUrl = singleFollower ? getProfileUrl(singleFollower) : undefined;

                return { profiles, title, content, actions, moreAction, clickUrl };
            }
            case NotificationType.Comment: {
                const profiles = notification.comment ? [notification.comment.author] : undefined;

                const title = notification.comment?.commentOn?.type ? (
                    <Trans>
                        <ProfileLink profile={notification.comment.author} /> commented on your{' '}
                        <strong>
                            <Select
                                value={notification.comment.commentOn.type}
                                _Post="post"
                                _Comment="comment"
                                _Quote="quote"
                                _Mirror="repost"
                                other="post"
                            />
                        </strong>
                    </Trans>
                ) : undefined;

                const content = !notification.comment ? undefined : isProfileMuted(notification.comment.author) ? (
                    <CollapsedContent authorMuted isQuote={false} />
                ) : (
                    <Link className="mt-1" href={getPostUrl(notification.comment)}>
                        <NotificationPostBody post={notification.comment} />
                    </Link>
                );

                const actions =
                    !notification.comment || isProfileMuted(notification.comment.author) ? null : (
                        <PostActions post={notification.comment} disablePadding />
                    );

                const moreAction = !notification.comment ? null : (
                    <MoreAction
                        source={notification.source}
                        author={notification.comment.author}
                        post={notification.comment}
                    />
                );

                const clickUrl = notification.comment ? getPostUrl(notification.comment) : undefined;

                return { profiles, title, content, actions, moreAction, clickUrl };
            }
            case NotificationType.Mention: {
                const profiles = notification.post ? [notification.post.author] : undefined;

                const title = notification.post?.type ? (
                    <Trans>
                        <ProfileLink profile={notification.post.author} /> mentioned you in a{' '}
                        <strong>
                            <Select
                                value={notification.post.type}
                                _Post="post"
                                _Comment="comment"
                                _Quote="quote"
                                _Mirror="repost"
                                other="post"
                            />
                        </strong>
                    </Trans>
                ) : undefined;

                const content = !notification.post ? undefined : isProfileMuted(notification.post.author) ? (
                    <CollapsedContent authorMuted isQuote={false} />
                ) : (
                    <Link className="mt-1" href={getPostUrl(notification.post)}>
                        <NotificationPostBody post={notification.post} />
                    </Link>
                );

                const actions =
                    !notification.post || isProfileMuted(notification.post.author) ? null : (
                        <PostActions post={notification.post} disablePadding />
                    );

                const moreAction = !notification.post ? null : (
                    <MoreAction
                        source={notification.post.source}
                        author={notification.post.author}
                        post={notification.post}
                    />
                );

                const clickUrl = notification.post ? getPostUrl(notification.post) : undefined;

                return { profiles, title, content, actions, moreAction, clickUrl };
            }
            case NotificationType.Mirror: {
                // It's allow to mirror multiple times.
                const mirrors = uniqBy(notification.mirrors, toProfileId);
                const profiles = mirrors;

                const title =
                    mirrors.length && notification.post?.type ? (
                        <Trans>
                            <NotificationProfiles profiles={mirrors} />{' '}
                            <Select
                                value={notification.source}
                                _Lens="reposted your"
                                _Farcaster="recasted your"
                                _Bsky="reposted your"
                                other="reposted your"
                            />{' '}
                            <strong>
                                <Select
                                    value={notification.post.type}
                                    _Post="post"
                                    _Comment="comment"
                                    _Quote="quote"
                                    _Mirror="repost"
                                    other="post"
                                />
                            </strong>
                        </Trans>
                    ) : undefined;

                const content = !notification.post ? undefined : isProfileMuted(notification.post.author) ? (
                    <CollapsedContent authorMuted isQuote={false} />
                ) : (
                    <Quote className="bg-bg" post={notification.post} disableAnimate />
                );

                const actions = null;

                const reporter = mirrors.length > 1 ? undefined : first(mirrors);
                const moreAction = reporter ? <MoreAction source={notification.source} author={reporter} /> : null;

                const clickUrl = notification.post ? getPostUrl(notification.post) : undefined;

                return { profiles, title, content, actions, moreAction, clickUrl };
            }
            case NotificationType.Act: {
                const profiles = notification.actions;

                const firstActed = first(notification.actions);
                const title =
                    firstActed && notification.post.type ? (
                        <Trans>
                            <NotificationProfiles profiles={notification.actions} /> <span>collected your </span>
                            <strong>
                                <Select
                                    value={notification.post.type}
                                    _Post="post"
                                    _Comment="comment"
                                    _Quote="quote"
                                    _Mirror="repost"
                                    other="post"
                                />
                            </strong>
                        </Trans>
                    ) : undefined;

                const content = !notification.post ? undefined : isProfileMuted(notification.post.author) ? (
                    <CollapsedContent authorMuted isQuote={false} />
                ) : (
                    <Quote className="bg-bg" post={notification.post} disableAnimate />
                );

                const actions = null;

                const moreAction = !notification.post ? null : (
                    <MoreAction
                        source={notification.post.source}
                        author={notification.post.author}
                        post={notification.post}
                    />
                );

                const clickUrl = notification.post ? getPostUrl(notification.post) : undefined;

                return { profiles, title, content, actions, moreAction, clickUrl };
            }
            default:
                safeUnreachable(type);
                return {
                    profiles: undefined,
                    title: null,
                    content: null,
                    actions: null,
                    moreAction: null,
                    clickUrl: undefined,
                };
        }
    }, [notification, router]);

    const { profiles, title, content, actions, moreAction, clickUrl } = notificationView;

    const handleNotificationClick = useCallback(
        (event: React.MouseEvent) => {
            const target = event.target as HTMLElement;
            if (target.closest('a') || target.closest('button') || target.closest('[role="button"]')) {
                return;
            }

            const selection = window.getSelection();
            if (selection && selection.toString().length !== 0) {
                return;
            }

            if (clickUrl) router.push(clickUrl);
        },
        [clickUrl, router],
    );

    if (!profiles) return;

    return (
        <motion.div
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="cursor-pointer border-b border-secondaryLine px-4 py-3 hover:bg-bg dark:border-line"
            onClick={handleNotificationClick}
        >
            <div className="flex justify-between">
                <div className="flex max-w-full flex-1 items-start gap-4">
                    <div className="flex h-10 items-center">
                        {Icon ? <Icon className="text-secondary" width={24} height={24} /> : null}
                    </div>
                    <div className="max-w-[calc(100%-40px)] flex-1">
                        <div className="flex flex-1 items-center justify-between">
                            <AvatarGroup profiles={profiles.slice(0, 3)} />
                            <div className="flex items-center space-x-2">
                                <SocialSourceIcon mono source={notification.source} className="text-second" />
                                {notification.timestamp &&
                                !(notification.type === NotificationType.Reaction && profiles.length > 1) ? (
                                    <span className="text-xs leading-4 text-secondary">
                                        <TimestampFormatter time={notification.timestamp} />
                                    </span>
                                ) : null}
                                {moreAction}
                            </div>
                        </div>
                        <div className="mt-2 flex min-w-0 items-center gap-[0.2em] whitespace-nowrap text-medium">
                            {title}
                        </div>
                        {content}
                        {actions}
                    </div>
                </div>
            </div>
        </motion.div>
    );
});
