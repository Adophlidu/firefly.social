'use client';

import { useRouter } from '@bprogress/next';
import FireflyMonochromeIcon from '@dimensiondev/assets/firefly-monochrome.svg';
import { SORTED_SCHEDULE_POST_SOURCES } from '@dimensiondev/constants/computed';
import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { compact, first, last } from 'lodash-es';
import { useCallback } from 'react';

import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import { resolvePostUrl } from '#/helpers/resolvePostUrl.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { PostMediaType, type ScheduleNotification, ScheduleTaskStatus } from '#/providers/types/Firefly.js';

interface ScheduleNotificationItemProps {
    data: ScheduleNotification;
}

export function ScheduleNotificationItem({ data }: ScheduleNotificationItemProps) {
    const router = useRouter();
    const timestamp = first(data.data.posts)?.publish_timestamp;
    const sortedPosts = compact(
        SORTED_SCHEDULE_POST_SOURCES.map((x) => {
            return data.data.posts.find((post) => {
                const source = resolveSocialSource(post.platform);
                return source === x;
            });
        }),
    );

    const sourceNames = sortedPosts.map((x) => resolveSourceName(resolveSocialSource(x.platform)));

    const sortedSourceNames =
        sourceNames.length > 1
            ? t`${sourceNames.slice(0, -1).join(', ')} and ${last(sourceNames) ?? ''}`
            : first(sourceNames);

    const description = sortedSourceNames
        ? data.status === ScheduleTaskStatus.Success
            ? t`Published successfully on ${sortedSourceNames}`
            : t`Failed to publish on ${sortedSourceNames}`
        : '';

    const firstPost = first(sortedPosts);
    const display_info = firstPost?.display_info;
    const handleClickPost = useCallback(() => {
        if (data.status === ScheduleTaskStatus.Success && firstPost?.post_id) {
            router.push(resolvePostUrl(resolveSocialSource(firstPost.platform), firstPost.post_id));
        } else if (data.status === ScheduleTaskStatus.Failed) {
            openComposeModal({
                chars: display_info?.content,
                source: sortedPosts.map((x) => resolveSocialSource(x.platform)),
                isFailedSchedulePost: true,
            });
        }
    }, [data.status, display_info?.content, firstPost?.platform, firstPost?.post_id, router, sortedPosts]);

    return (
        <motion.div
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="cursor-pointer border-b border-secondaryLine px-4 py-3 hover:bg-bg dark:border-line"
            onClick={handleClickPost}
        >
            <div className="flex w-full items-start gap-4">
                <CalendarIcon className="shrink-0 text-secondary" width={24} height={24} />
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                        <div className="text-medium font-bold leading-4 text-main">
                            <Trans>Scheduled Post</Trans>
                        </div>
                        <div className="flex items-center space-x-2">
                            <FireflyMonochromeIcon
                                fontSize={15}
                                width={15}
                                height={15}
                                className="inline shrink-0 text-second"
                            />
                            {timestamp ? (
                                <span className="text-xs leading-4 text-secondary">
                                    <TimestampFormatter time={timestamp} />
                                </span>
                            ) : null}
                        </div>
                    </div>

                    <div className="mt-3 text-medium leading-4 text-main">{description}</div>
                    <div className="mt-3 rounded-2xl border border-line bg-bg p-3">
                        {data.status === ScheduleTaskStatus.Failed ? (
                            <div className="text-[12px] font-bold leading-4 text-danger">
                                <Trans>Failed Post</Trans>
                            </div>
                        ) : null}
                        <div className="line-clamp-5 break-words text-left text-medium leading-6">
                            {firstPost?.display_info?.content}
                            {firstPost?.display_info?.media_type?.length ? (
                                <span>
                                    <br />
                                    {firstPost?.display_info.media_type
                                        .map((x) => {
                                            if (x === PostMediaType.Text) return;
                                            return `[${x}]`;
                                        })
                                        .filter(Boolean)
                                        .join('')}
                                </span>
                            ) : null}
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
