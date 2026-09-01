'use client';

import { PageRoute } from '@dimensiondev/enums';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { ChatBubbleOvalLeftIcon } from '@heroicons/react/24/outline';
import { ChatBubbleOvalLeftIcon as ChatBubbleOvalLeftSolidIcon } from '@heroicons/react/24/solid';
import { Trans } from '@lingui/react/macro';
import { usePathname } from 'next/navigation.js';
import { memo } from 'react';

import { Link } from '#/components/Link.js';

interface ChatMenuProps {
    isSelected: boolean;
    collapsed: boolean;
    size?: number;
}

export const ChatMenu = memo<ChatMenuProps>(function ChatMenu({ isSelected, collapsed, size = 20 }) {
    // Next's own idea of the current route — NOT the address bar. ChatEmbed
    // mirrors an active session id into the URL via raw history.replaceState
    // (see its doc comment), so the address bar can show `/chat/:id` while
    // Next's router still believes it never left bare `/chat`. A Link click
    // to `/chat` in that state is a no-op from Next's perspective: same
    // route, no re-render, iframe never resets.
    const pathname = usePathname();
    return (
        <BaseMenuItem
            href={PageRoute.Chat}
            isSelected={isSelected}
            collapsed={collapsed}
            menuName={<Trans>Chat</Trans>}
            icon={
                <span className="relative flex size-5 items-center justify-center">
                    <ChatBubbleOvalLeftIcon
                        width={size}
                        height={size}
                        className={isSelected ? 'hidden' : 'block group-hover:hidden'}
                    />
                    <ChatBubbleOvalLeftSolidIcon
                        width={size}
                        height={size}
                        className={isSelected ? 'block' : 'hidden group-hover:block'}
                    />
                </span>
            }
            LinkComponent={Link}
            onClick={(event) => {
                if (!isRoutePathname(stripLocalePathname(pathname), PageRoute.Chat, true)) return;
                // Next already considers us on bare /chat, so the default
                // Link navigation below would do nothing either way.
                event.preventDefault();
                if (isRoutePathname(stripLocalePathname(window.location.pathname), PageRoute.Chat, true)) return;
                // Address bar disagrees with Next (the replaceState desync
                // above) — ask ChatEmbed to reset to a fresh blank chat.
                window.dispatchEvent(new Event('firefly-chat-reset'));
            }}
        />
    );
});
