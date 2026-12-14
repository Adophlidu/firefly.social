'use client';

import { PageRoute } from '@dimensiondev/enums';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { t } from '@lingui/core/macro';
import { memo, useEffect, useRef, useState } from 'react';

import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import {
    DIRECT_MESSAGE_PANEL_MEDIA_QUERY,
    OPEN_DIRECT_MESSAGE_PANEL_EVENT,
} from '#/controllers/openDirectMessagePanel.js';
import { dynamic } from '#/esm/dynamic.js';
import { usePathname } from '#/esm/navigation.js';
import { canHostFloatingWindow } from '#/helpers/canHostFloatingWindow.js';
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

function closeDmCompanion() {
    useDockStore.getState().setDmChip(null);
    useDockStore.getState().close('dm');
}

function updateDirectMessagePanelIsOpen(isOpen: boolean) {
    useGlobalState.getState().updateDirectMessagePanelIsOpen(isOpen);
}

/**
 * The active DM window. Reads dock placement only while a conversation is open or minimized,
 * and publishes the ephemeral DM avatar chip to the unified Floating Dock capsule.
 */
const DirectMessagePanelSlot = memo(function DirectMessagePanelSlot({ request }: { request: PanelRequest }) {
    const placement = useDockPlacement('dm');
    const isPanel = placement.type === 'panel';
    const panelTitle = request.target.name || request.target.handle;

    useEffect(() => {
        useDockStore.getState().setDmChip({
            label: t`Conversation with ${panelTitle}`,
            name: panelTitle,
            avatarUrl: request.target.avatarUrl,
        });
    }, [panelTitle, request.target.avatarUrl]);

    useEffect(() => () => useDockStore.getState().setDmChip(null), []);

    useEffect(() => {
        updateDirectMessagePanelIsOpen(isPanel);
    }, [isPanel]);

    useEffect(() => () => updateDirectMessagePanelIsOpen(false), []);

    return (
        <DirectMessagePanel
            openRequestId={request.id}
            target={request.target}
            placement={placement}
            onMinimize={minimizeDmCompanion}
            onClose={closeDmCompanion}
        />
    );
});

export const DirectMessagePanelHost = memo(function DirectMessagePanelHost() {
    const pathname = usePathname();
    const [request, setRequest] = useState<PanelRequest>();
    const dockState = useDockStore.use.panels().dm;
    const isWideEnough = useMediaQuery(DIRECT_MESSAGE_PANEL_MEDIA_QUERY, true);

    useEffect(() => {
        const handleOpen = (event: Event) => {
            const { detail } = event as CustomEvent<DirectMessagePanelTarget>;
            useDockStore.getState().open('dm');
            setRequest((current) => ({ id: (current?.id ?? 0) + 1, target: detail }));
        };

        window.addEventListener(OPEN_DIRECT_MESSAGE_PANEL_EVENT, handleOpen);
        return () => window.removeEventListener(OPEN_DIRECT_MESSAGE_PANEL_EVENT, handleOpen);
    }, []);

    useEffect(() => {
        const isMessagesRoute = isRoutePathname(pathname, PageRoute.Messages);
        if (isMessagesRoute || !isWideEnough || !canHostFloatingWindow()) closeDmCompanion();
    }, [isWideEnough, pathname]);

    useEffect(() => {
        if (dockState === 'closed') {
            useDockStore.getState().setDmChip(null);
            setRequest(undefined);
        }
    }, [dockState]);

    useEffect(() => closeDmCompanion, []);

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
