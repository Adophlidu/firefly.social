'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { usePathname } from 'next/navigation.js';
import { memo, useEffect, useRef, useState } from 'react';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import {
    DIRECT_MESSAGE_PANEL_MEDIA_QUERY,
    OPEN_DIRECT_MESSAGE_PANEL_EVENT,
} from '#/controllers/openDirectMessagePanel.js';
import { dynamic } from '#/esm/dynamic.js';
import { invalidateDmCounters } from '#/hooks/useDmSession.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

const DirectMessagePanel = dynamic(
    () => import('#/components/DirectMessagePanel.js').then((module) => module.DirectMessagePanel),
    { ssr: false },
);

interface PanelRequest {
    id: number;
    target: DirectMessagePanelTarget;
}

export const DirectMessagePanelHost = memo(function DirectMessagePanelHost() {
    const pathname = usePathname();
    const isWalletOpen = useGlobalState.use.fireflyWalletIsOpen();
    const { updateDirectMessagePanelIsOpen, updateFireflyWalletIsOpen } = useGlobalState();
    const [request, setRequest] = useState<PanelRequest>();
    // Minimizing keeps the iframe mounted (see DirectMessagePanel), so the window's visibility is
    // host state: it decides both what the sidebar badge may show and what the DM app is told.
    const [isMinimized, setIsMinimized] = useState(false);
    // The panel is a desktop affordance — below this width it is display:none, which would leave a
    // live, unreachable DM app running behind the layout. Same query the opener checks.
    const isWideEnough = useMediaQuery(DIRECT_MESSAGE_PANEL_MEDIA_QUERY, true);

    useEffect(() => {
        const handleOpen = (event: Event) => {
            const { detail } = event as CustomEvent<DirectMessagePanelTarget>;
            updateFireflyWalletIsOpen(false);
            setIsMinimized(false);
            setRequest((current) => ({ id: (current?.id ?? 0) + 1, target: detail }));
        };

        window.addEventListener(OPEN_DIRECT_MESSAGE_PANEL_EVENT, handleOpen);
        return () => window.removeEventListener(OPEN_DIRECT_MESSAGE_PANEL_EVENT, handleOpen);
    }, [updateFireflyWalletIsOpen]);

    useEffect(() => {
        // `/en/messages` is the same route as `/messages`: matching the raw pathname would leave
        // the panel open next to the full-page embed, i.e. two live DM apps.
        const isMessagesRoute = isRoutePathname(stripLocalePathname(pathname), PageRoute.Messages);
        if (isMessagesRoute || !isWideEnough) setRequest(undefined);
    }, [isWideEnough, pathname]);

    useEffect(() => {
        // A minimized or wallet-covered window is not "open" as far as the badge is concerned: the
        // user is not looking at the conversation, so unread counts must surface again.
        updateDirectMessagePanelIsOpen(Boolean(request) && !isMinimized && !isWalletOpen);
    }, [isMinimized, isWalletOpen, request, updateDirectMessagePanelIsOpen]);

    useEffect(() => () => updateDirectMessagePanelIsOpen(false), [updateDirectMessagePanelIsOpen]);

    // Whatever was read inside the frame lands in the badge as soon as the window goes away —
    // only then, so a page that never opened the panel does not refetch counters on mount.
    const hadRequestRef = useRef(false);
    useEffect(() => {
        if (request) {
            hadRequestRef.current = true;
            return;
        }
        if (!hadRequestRef.current) return;
        hadRequestRef.current = false;
        invalidateDmCounters();
    }, [request]);

    if (!request) return null;

    // The wallet drawer takes the same bottom-right slot, so the window hides underneath it rather
    // than closing: the conversation comes back as it was once the wallet is dismissed.
    return (
        <DirectMessagePanel
            openRequestId={request.id}
            target={request.target}
            isHidden={isWalletOpen}
            isMinimized={isMinimized}
            onMinimizedChange={setIsMinimized}
            onClose={() => setRequest(undefined)}
        />
    );
});
