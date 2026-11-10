'use client';

import { PageRoute } from '@dimensiondev/enums';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { MenuIcon } from '#/components/SideBar/MenuIcon.js';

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
            menuName={<Trans>Firefly AI</Trans>}
            icon={<MenuIcon name="chat" SelectedIcon={FireflyAiIcon} isSelected={isSelected} size={size} />}
            LinkComponent={Link}
            onClick={(event) => {
                // Already on a blank chat: nothing to reset.
                if (isRoutePathname(stripLocalePathname(window.location.pathname), PageRoute.Chat, true)) {
                    event.preventDefault();
                    return;
                }
                // A thread switched inside the chat frame only rewrites the address,
                // so Next's page is still `/chat` and the Link would change the
                // address without resetting the frame. A mounted ChatEmbed takes
                // over by cancelling this event; otherwise the Link navigates.
                const reset = new Event('firefly-chat-reset', { cancelable: true });
                window.dispatchEvent(reset);
                if (reset.defaultPrevented) event.preventDefault();
            }}
        />
    );
});
