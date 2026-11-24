'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { useSelectedLayoutSegments } from 'next/navigation.js';
import { memo, useEffect, useRef, useState } from 'react';

import { useAgent } from '#/components/AgentProvider.js';
import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import {
    DIRECT_MESSAGE_PANEL_MEDIA_QUERY,
    OPEN_DIRECT_MESSAGE_PANEL_EVENT,
} from '#/controllers/openDirectMessagePanel.js';
import { dynamic } from '#/esm/dynamic.js';
import { usePathname } from '#/esm/navigation.js';
import { canHostFloatingWindow } from '#/helpers/canHostFloatingWindow.js';
import { canMountFireflyWallet } from '#/helpers/canMountFireflyWallet.js';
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

function minimizeDmCompanion() {
    useDockStore.getState().minimize('dm');
}

/** Minimized or overflowed: `open` expands it and brings it to the front either way. */
function restoreDmCompanion() {
    useDockStore.getState().open('dm');
}

function closeDmCompanion() {
    useDockStore.getState().close('dm');
}

function updateDirectMessagePanelIsOpen(isOpen: boolean) {
    useGlobalState.getState().updateDirectMessagePanelIsOpen(isOpen);
}

/**
 * The open window. Only this part reads the dock placement (the wallet's presence and the
 * viewport, re-rendering on resize), so a page without a DM window computes none of it.
 */
const DirectMessagePanelSlot = memo(function DirectMessagePanelSlot({ request }: { request: PanelRequest }) {
    const agent = useAgent();
    const segments = useSelectedLayoutSegments();
    // With the wallet drawer and the other docked windows, the dock decides whether the window is
    // a panel (and in which column), a launcher, or hidden. Every case keeps the iframe mounted
    // (see DirectMessagePanel), so the window's visibility decides both what the sidebar badge may
    // show and what the DM app is told.
    const placement = useDockPlacement('dm', canMountFireflyWallet(agent, segments));
    const isPanel = placement.type === 'panel';

    useEffect(() => {
        // A window shown as a launcher (minimized, or no free column) or hidden (under the wallet
        // on a single-column viewport) is not "open" as far as the badge is concerned: the user is
        // not looking at the conversation, so unread counts must surface again.
        updateDirectMessagePanelIsOpen(isPanel);
    }, [isPanel]);

    useEffect(() => () => updateDirectMessagePanelIsOpen(false), []);

    return (
        <DirectMessagePanel
            openRequestId={request.id}
            target={request.target}
            placement={placement}
            onMinimize={minimizeDmCompanion}
            onRestore={restoreDmCompanion}
            onClose={closeDmCompanion}
        />
    );
});

export const DirectMessagePanelHost = memo(function DirectMessagePanelHost() {
    const pathname = usePathname();
    const [request, setRequest] = useState<PanelRequest>();
    // Expanded/minimized/closed lives in the dock store.
    const dockState = useDockStore.use.companions().dm;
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
        // run two live DM apps. A page without the iframe bridge cannot serve the DM app's requests.
        const isMessagesRoute = isRoutePathname(pathname, PageRoute.Messages);
        if (isMessagesRoute || !isWideEnough || !canHostFloatingWindow()) closeDmCompanion();
    }, [isWideEnough, pathname]);

    // Closed through the store (Close button, route, viewport, or any other caller): drop the
    // request, which unmounts the window.
    useEffect(() => {
        if (dockState === 'closed') setRequest(undefined);
    }, [dockState]);

    useEffect(() => closeDmCompanion, []);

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

    if (!request || dockState === 'closed') return null;

    return <DirectMessagePanelSlot request={request} />;
});
