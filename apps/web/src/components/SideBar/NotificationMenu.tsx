'use client';

import '#/styles/notification.css';

import NotificationSelectedIcon from '@dimensiondev/assets/notification.selected.svg';
import NotificationDotIcon from '@dimensiondev/assets/notification-dot.svg';
import { NotificationSourceType, PageRoute, Source } from '@dimensiondev/enums';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { usePathname } from 'next/navigation.js';
import { memo, useCallback } from 'react';

import { Link } from '#/components/Link.js';
import { MenuIcon } from '#/components/SideBar/MenuIcon.js';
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

    return (
        <BaseMenuItem
            href={resolveNotificationUrl(
                recordWithNew?.type ? resolveNotificationSource(recordWithNew.type) : Source.Notifications,
            )}
            isSelected={isSelected}
            collapsed={collapsed}
            menuName={<Trans>Notifications</Trans>}
            icon={
                // Unread items keep the looping swing on the dotted bell (never the current route, so
                // never selected); the hover ring only plays on the plain outline bell.
                hasNewNotification ? (
                    <span className="relative flex size-5 items-center justify-center">
                        <NotificationDotIcon className="swing-animation" width={size} height={size} />
                    </span>
                ) : (
                    <MenuIcon
                        name="notifications"
                        SelectedIcon={NotificationSelectedIcon}
                        isSelected={isSelected}
                        size={size}
                    />
                )
            }
            onClick={onLinkClick}
            LinkComponent={Link}
        />
    );
});
