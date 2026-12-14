'use client';

import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { ChatIcon } from '@dimensiondev/icons/ChatIcon';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useSyncExternalStore } from 'react';

import { DockPanel } from '#/components/DockPanel.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { usePathname } from '#/esm/navigation.js';
import { canHostFloatingWindow, FLOATING_WINDOW_MEDIA_QUERY } from '#/helpers/canHostFloatingWindow.js';
import { isEventIframeShellPath } from '#/helpers/isEventIframeShellPath.js';
import { useDockPlacement } from '#/hooks/useDockLayout.js';
import { useDockStore } from '#/store/useDockStore.js';

function subscribeToNothing() {
    return () => {};
}

function canHostOnServer() {
    return false;
}

function minimizeGroupChat() {
    useDockStore.getState().minimize('groupChat');
}

function closeGroupChat() {
    useDockStore.getState().close('groupChat');
}

const GroupChatMiniPanelSlot = memo(function GroupChatMiniPanelSlot() {
    const placement = useDockPlacement('groupChat');

    return (
        <DockPanel
            panelId="groupChat"
            placement={placement}
            label={t`Group Chat`}
            icon={<ChatIcon width={20} height={20} className="mr-2" />}
            title={<Trans>Group Chat</Trans>}
            onMinimize={minimizeGroupChat}
        >
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-bg text-second">
                    <ChatIcon width={24} height={24} />
                </div>
                <p className="text-medium font-semibold text-main">
                    <Trans>Group Chat</Trans>
                </p>
                <p className="text-sm text-second">
                    <Trans>Community and trading group chats are coming soon.</Trans>
                </p>
            </div>
        </DockPanel>
    );
});

/**
 * Reserved host for the Group Chat floating dock slot, gated by `NEXT_PUBLIC_GROUP_CHAT`.
 */
export const GroupChatMiniPanelHost = memo(function GroupChatMiniPanelHost() {
    const pathname = usePathname();
    const dockState = useDockStore.use.panels().groupChat;
    const isWideEnough = useMediaQuery(FLOATING_WINDOW_MEDIA_QUERY, true);
    const canHost = useSyncExternalStore(subscribeToNothing, canHostFloatingWindow, canHostOnServer);
    const isAvailable = FEATURE_FLAGS.groupChat && isWideEnough && canHost && !isEventIframeShellPath(pathname);

    useEffect(() => {
        useDockStore.getState().setSlotAvailable('groupChat', isAvailable);
        if (!isAvailable) closeGroupChat();
    }, [isAvailable]);

    useEffect(
        () => () => {
            useDockStore.getState().setSlotAvailable('groupChat', false);
            closeGroupChat();
        },
        [],
    );

    if (!isAvailable || dockState === 'closed') return null;

    return <GroupChatMiniPanelSlot />;
});
