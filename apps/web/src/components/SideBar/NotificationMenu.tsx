'use client';

import '#/styles/notification.css';

import NotificationSelectedIcon from '@dimensiondev/assets/notification.selected.svg';
import NotificationIcon from '@dimensiondev/assets/notification.svg';
import NotificationDotIcon from '@dimensiondev/assets/notification-dot.svg';
import NotificationDotSelectedIcon from '@dimensiondev/assets/notification-dot-selected.svg';
import { NotificationSourceType, PageRoute, Source } from '@dimensiondev/enums';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { classNames } from '@dimensiondev/utils/classNames';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { usePathname } from 'next/navigation.js';
import { memo, useCallback } from 'react';

import { Link } from '#/components/Link.js';
import { resolveNotificationUrl } from '#/helpers/resolveNotificationUrl.js';
import { useNewestNotification } from '#/hooks/useNewestNotification.js';
import { captureNotificationMenuClick } from '#/providers/telemetry/captureNotificationEvent.js';

interface NotificationMenuProps {
    isSelected: boolean;
    collapsed: boolean;
    size?: number;
}

function resolveNotificationSource(source: NotificationSourceType) {
    switch (source) {
        case NotificationSourceType.Tips:
        case NotificationSourceType.Schedule:
            return Source.Notifications;
        case NotificationSourceType.Farcaster:
            return Source.Farcaster;
        case NotificationSourceType.Bsky:
            return Source.Bsky;
        case NotificationSourceType.Lens:
            return Source.Lens;
        case NotificationSourceType.X:
            return Source.Twitter;
        default:
            safeUnreachable(source);
            return Source.Notifications;
    }
}

export const NotificationMenu = memo<NotificationMenuProps>(function NotificationMenuIcon({
    isSelected,
    collapsed,
    size = 20,
}) {
    const pathname = usePathname();

    const recordWithNew = useNewestNotification();
    const hasNewNotification = !!recordWithNew && !isRoutePathname(pathname, PageRoute.Notifications);

    const onLinkClick = useCallback(() => {
        if (hasNewNotification) {
            captureNotificationMenuClick();
        }
    }, [hasNewNotification]);

    const NormalIcon = hasNewNotification ? NotificationDotIcon : NotificationIcon;
    const SelectedIcon = hasNewNotification ? NotificationDotSelectedIcon : NotificationSelectedIcon;
    const swingClassName = hasNewNotification ? 'swing-animation' : '';

    return (
        <BaseMenuItem
            href={resolveNotificationUrl(
                recordWithNew?.type ? resolveNotificationSource(recordWithNew.type) : Source.Notifications,
            )}
            isSelected={isSelected}
            collapsed={collapsed}
            menuName={<Trans>Notifications</Trans>}
            icon={
                <span className="relative flex size-5 items-center justify-center">
                    <NormalIcon
                        className={classNames(swingClassName, isSelected ? 'hidden' : 'block group-hover:hidden')}
                        width={size}
                        height={size}
                    />
                    <SelectedIcon
                        className={classNames(swingClassName, isSelected ? 'block' : 'hidden group-hover:block')}
                        width={size}
                        height={size}
                    />
                </span>
            }
            onClick={onLinkClick}
            LinkComponent={Link}
        />
    );
});
