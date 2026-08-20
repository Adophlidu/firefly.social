'use client';

import { PageRoute } from '@dimensiondev/enums';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { SparklesIcon } from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { Link } from '#/components/Link.js';

interface ChatMenuProps {
    isSelected: boolean;
    collapsed: boolean;
    size?: number;
}

export const ChatMenu = memo<ChatMenuProps>(function ChatMenu({ isSelected, collapsed, size = 20 }) {
    return (
        <BaseMenuItem
            href={PageRoute.Chat}
            isSelected={isSelected}
            collapsed={collapsed}
            menuName={<Trans>Chat</Trans>}
            icon={
                <span className="flex size-5 items-center justify-center">
                    <SparklesIcon width={size} height={size} />
                </span>
            }
            LinkComponent={Link}
            onClick={(event) => {
                // Already on the blank /chat page — a same-route navigation
                // remounts ChatEmbed and reloads the iframe. Use the address
                // bar (not Next's pathname) because a live session is mirrored
                // with replaceState while Next still thinks we are on `/chat`.
                if (isRoutePathname(stripLocalePathname(window.location.pathname), PageRoute.Chat, true)) {
                    event.preventDefault();
                }
            }}
        />
    );
});
