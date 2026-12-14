'use client';

import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useRef } from 'react';

import { DockPanel } from '#/components/DockPanel.js';
import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import { createDmPanelVisibilityMessage, resolveDmPanelIframeSrc } from '#/helpers/dmIframe.js';
import type { DockPlacement } from '#/helpers/resolveDockLayout.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';
import { useIframeFocusTracker } from '#/hooks/useIframeFocusTracker.js';

interface DirectMessagePanelProps {
    openRequestId: number;
    target: DirectMessagePanelTarget;
    /** Dock placement: only `panel` is visible; `minimized`/`hidden` keeps the frame mounted. */
    placement: DockPlacement;
    onMinimize: () => void;
    onClose: () => void;
}

/**
 * Floating DM window: shared `DockPanel` chrome around the standalone DM app, embedded
 * same-origin through the `/dm-iframe` rewrite. Keeps the iframe mounted when minimized and
 * notifies the DM app whenever visibility changes so unread counts remain accurate.
 */
export const DirectMessagePanel = memo(function DirectMessagePanel({
    openRequestId,
    target,
    placement,
    onMinimize,
    onClose,
}: DirectMessagePanelProps) {
    const frameRef = useRef<HTMLIFrameElement>(null);
    const bridgeFrameRef = useBridgeFrameRef('dm', frameRef);
    const src = resolveDmPanelIframeSrc(target.targetUserId);
    const panelTitle = target.name || target.handle;
    const isVisible = placement.type === 'panel';

    useIframeFocusTracker('dm', frameRef, isVisible);

    const postVisibility = useCallback((visible: boolean) => {
        frameRef.current?.contentWindow?.postMessage(createDmPanelVisibilityMessage(visible), window.location.origin);
    }, []);

    useEffect(() => {
        postVisibility(isVisible);
    }, [isVisible, openRequestId, postVisibility]);

    return (
        <DockPanel
            panelId="dm"
            placement={placement}
            label={t`Conversation with ${panelTitle}`}
            icon={<MailIcon width={20} height={20} className="mr-2" />}
            title={<Trans>Firefly Message</Trans>}
            onMinimize={onMinimize}
            onClose={onClose}
        >
            <iframe
                key={src}
                ref={bridgeFrameRef}
                title="Firefly Messages"
                src={src}
                tabIndex={isVisible ? 0 : -1}
                className="min-h-0 w-full flex-1 border-0"
                onLoad={() => postVisibility(isVisible)}
            />
        </DockPanel>
    );
});
