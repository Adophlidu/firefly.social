'use client';

import '#/styles/notification.css';

import { NotificationTab, PageRoute } from '@dimensiondev/enums';
import { NotificationIcon } from '@dimensiondev/icons/NotificationIcon';
import { NotificationUnreadIcon } from '@dimensiondev/icons/NotificationUnreadIcon';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback } from 'react';

import { Link } from '#/components/Link.js';
import { MenuIcon } from '#/components/SideBar/MenuIcon.js';
import { usePathname } from '#/esm/navigation.js';
import { resolveNotificationSourceTab } from '#/helpers/resolveNotificationTab.js';
import { resolveNotificationUrl } from '#/helpers/resolveNotificationUrl.js';
import { useNewestNotification } from '#/hooks/useNewestNotification.js';
import { captureNotificationMenuClick } from '#/providers/telemetry/captureNotificationEvent.js';

interface NotificationMenuProps {
    isSelected: boolean;
    collapsed: boolean;
    size?: number;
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
                recordWithNew?.type ? resolveNotificationSourceTab(recordWithNew.type) : NotificationTab.All,
            )}
            isSelected={isSelected}
            collapsed={collapsed}
            menuName={<Trans>Notifications</Trans>}
            icon={
                // Unread items keep the looping swing on the dotted bell (never the current route, so
                // never selected); the hover ring only plays on the plain outline bell.
                hasNewNotification ? (
                    <span className="relative flex size-6 items-center justify-center md:size-5 [&>svg]:size-6 md:[&>svg]:size-5">
                        <NotificationUnreadIcon className="swing-animation" width={size} height={size} />
                    </span>
                ) : (
                    <MenuIcon
                        name="notifications"
                        SelectedIcon={NotificationIcon}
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
