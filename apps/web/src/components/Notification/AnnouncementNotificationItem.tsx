'use client';

import { useRouter } from '@bprogress/next';
import FireflyMonochromeIcon from '@dimensiondev/assets/firefly-monochrome.svg';
import { MegaphoneIcon } from '@dimensiondev/icons/MegaphoneIcon';
import { NotificationIcon } from '@dimensiondev/icons/NotificationIcon';
import { cn } from '@dimensiondev/utils/cn';
import { motion } from 'framer-motion';
import { memo, useCallback, useMemo } from 'react';

import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { openWindow } from '#/helpers/openWindow.js';
import { resolveAnnouncementLink } from '#/helpers/resolveAnnouncementLink.js';
import type { AnnouncementNotification } from '#/providers/types/Firefly.js';

interface AnnouncementNotificationItemProps {
    notification: AnnouncementNotification;
}

/**
 * A Firefly system message: an `announcement` row, or a row of a type this
 * client does not know, shown as its title and body. The row opens its
 * `link_url` when it has one (MX-19423). Layout follows the reward row.
 */
export const AnnouncementNotificationItem = memo<AnnouncementNotificationItemProps>(
    function AnnouncementNotificationItem({ notification }) {
        const router = useRouter();
        const { variant, title, body, linkUrl } = notification.data;
        // Announcements get the megaphone; rows of an unknown type keep the generic bell.
        const Icon = variant === 'announcement' ? MegaphoneIcon : NotificationIcon;
        const link = useMemo(() => resolveAnnouncementLink(linkUrl), [linkUrl]);

        const handleClick = useCallback(() => {
            if (!link) return;
            if (link.kind === 'internal') router.push(link.path);
            else openWindow(link.url);
        }, [link, router]);

        return (
            <motion.div
                initial={false}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={cn('border-b border-secondaryLine px-4 py-3 dark:border-line', {
                    'cursor-pointer hover:bg-bg': !!link,
                })}
                onClick={link ? handleClick : undefined}
            >
                <div className="flex w-full items-start gap-4">
                    <Icon className="shrink-0 text-secondary" width={24} height={24} />
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 truncate text-medium font-bold leading-4 text-main">{title}</div>
                            <div className="flex shrink-0 items-center space-x-2">
                                <FireflyMonochromeIcon
                                    fontSize={15}
                                    width={15}
                                    height={15}
                                    className="inline shrink-0 text-second"
                                />
                                <span className="text-xs leading-4 text-secondary">
                                    <TimestampFormatter time={notification.timestamp} />
                                </span>
                            </div>
                        </div>
                        {body ? (
                            <p
                                className={cn(
                                    'line-clamp-4 whitespace-pre-line break-words text-medium leading-5 text-main',
                                    { 'mt-2': !!title },
                                )}
                            >
                                {body}
                            </p>
                        ) : null}
                    </div>
                </div>
            </motion.div>
        );
    },
);
