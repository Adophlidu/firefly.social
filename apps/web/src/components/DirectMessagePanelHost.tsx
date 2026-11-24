'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { memo, useEffect, useRef, useState } from 'react';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import {
    DIRECT_MESSAGE_PANEL_MEDIA_QUERY,
    OPEN_DIRECT_MESSAGE_PANEL_EVENT,
} from '#/controllers/openDirectMessagePanel.js';
import { dynamic } from '#/esm/dynamic.js';
import { usePathname } from '#/esm/navigation.js';
import { invalidateDmCounters } from '#/hooks/useDmSession.js';
import { useDockPlacement } from '#/hooks/useDockLayout.js';
import { useDockStore } from '#/store/useDockStore.js';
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
    const { updateDirectMessagePanelIsOpen } = useGlobalState();
    const [request, setRequest] = useState<PanelRequest>();
    // Expanded/minimized/closed lives in the dock store, which also decides — with the wallet
    // drawer and the other docked windows — whether the window is a panel (and in which column), a
    // launcher, or hidden. Every case keeps the iframe mounted (see DirectMessagePanel), so the
    // window's visibility is host state: it decides both what the sidebar badge may show and what
    // the DM app is told.
    const dockState = useDockStore.use.companions().dm;
    const placement = useDockPlacement('dm');
    // The panel is a desktop affordance — below this width it is display:none, which would leave a
    // live, unreachable DM app running behind the layout. Same query the opener checks.
    const isWideEnough = useMediaQuery(DIRECT_MESSAGE_PANEL_MEDIA_QUERY, true);

    useEffect(() => {
        const handleOpen = (event: Event) => {
            const { detail } = event as CustomEvent<DirectMessagePanelTarget>;
            // Expands (or restores) the window and brings it to the front; on a single-column
            // viewport it takes the wallet's slot, so the store closes the wallet there.
            useDockStore.getState().open('dm');
            setRequest((current) => ({ id: (current?.id ?? 0) + 1, target: detail }));
        };

        window.addEventListener(OPEN_DIRECT_MESSAGE_PANEL_EVENT, handleOpen);
        return () => window.removeEventListener(OPEN_DIRECT_MESSAGE_PANEL_EVENT, handleOpen);
    }, []);

    useEffect(() => {
        // The Messages route hosts the full-page embed; keeping the panel open next to it would
        // run two live DM apps.
        const isMessagesRoute = isRoutePathname(pathname, PageRoute.Messages);
        if (isMessagesRoute || !isWideEnough) useDockStore.getState().close('dm');
    }, [isWideEnough, pathname]);

    // Closed through the store (Close button, route, viewport, or any other caller): drop the
    // request, which unmounts the window.
    useEffect(() => {
        if (dockState === 'closed') setRequest(undefined);
    }, [dockState]);

    useEffect(() => () => useDockStore.getState().close('dm'), []);

    const isOpen = Boolean(request) && dockState !== 'closed';
    const isPanel = placement.type === 'panel';

    useEffect(() => {
        // A window shown as a launcher (minimized, or no free column) or hidden (under the wallet
        // on a single-column viewport) is not "open" as far as the badge is concerned: the user is
        // not looking at the conversation, so unread counts must surface again.
        updateDirectMessagePanelIsOpen(isOpen && isPanel);
    }, [isOpen, isPanel, updateDirectMessagePanelIsOpen]);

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

    if (!request || !isOpen) return null;

    return (
        <DirectMessagePanel
            openRequestId={request.id}
            target={request.target}
            placement={placement}
            onMinimize={() => useDockStore.getState().minimize('dm')}
            // Minimized or overflowed: `open` expands it and brings it to the front either way.
            onRestore={() => useDockStore.getState().open('dm')}
            onClose={() => useDockStore.getState().close('dm')}
        />
    );
});
