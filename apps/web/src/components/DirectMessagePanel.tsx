'use client';

import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { ContactAvatar } from '@dimensiondev/ui/ContactAvatar';
import { resolveInitials } from '@dimensiondev/utils/resolveInitials';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useRef } from 'react';

import { DockPanel } from '#/components/DockPanel.js';
import type { DirectMessagePanelTarget } from '#/controllers/openDirectMessagePanel.js';
import { createDmPanelVisibilityMessage, resolveDmPanelIframeSrc } from '#/helpers/dmIframe.js';
import type { DockPlacement } from '#/helpers/resolveDockLayout.js';
import { useBridgeFrameRef } from '#/hooks/useBridgeFrameRef.js';

interface DirectMessagePanelProps {
    openRequestId: number;
    target: DirectMessagePanelTarget;
    /**
     * Dock slot. Only a panel is visible; as a launcher (minimized, or no free column) or hidden
     * (under the wallet on a single-column viewport) the frame stays mounted and the DM app is told
     * it is not visible.
     */
    placement: DockPlacement;
    onMinimize: () => void;
    /** The launcher was clicked. */
    onRestore: () => void;
    onClose: () => void;
}

/**
 * Floating DM window: the dock's shared chrome (`DockPanel`: position, launcher, minimize/close)
 * around the standalone DM app, embedded same-origin through the `/dm-iframe` rewrite.
 *
 * The peer's avatar and name live inside the iframe's own thread header, so the expanded chrome
 * is the same app-title bar as the Firefly Wallet drawer, and the launcher shows the peer's avatar.
 * Minimizing hides the section rather than unmounting the iframe: an unmount would drop the loaded
 * conversation and reload the whole app on restore. The app is told about that instead, since a
 * hidden frame still runs and would otherwise keep marking the conversation read behind the user's
 * back. Whenever the dock does not show the window as a panel it works the same way.
 */
export const DirectMessagePanel = memo(function DirectMessagePanel({
    openRequestId,
    target,
    placement,
    onMinimize,
    onRestore,
    onClose,
}: DirectMessagePanelProps) {
    const frameRef = useRef<HTMLIFrameElement>(null);
    const bridgeFrameRef = useBridgeFrameRef('dm', frameRef);
    const src = resolveDmPanelIframeSrc(target.targetUserId);
    const panelTitle = target.name || target.handle;
    const isVisible = placement.type === 'panel';

    const postVisibility = useCallback((visible: boolean) => {
        // Same-origin through the rewrite, so the frame's own origin is this one.
        frameRef.current?.contentWindow?.postMessage(createDmPanelVisibilityMessage(visible), window.location.origin);
    }, []);

    useEffect(() => {
        postVisibility(isVisible);
    }, [isVisible, openRequestId, postVisibility]);

    return (
        <DockPanel
            placement={placement}
            label={t`Conversation with ${panelTitle}`}
            icon={<MailIcon width={20} height={20} className="mr-2" />}
            title={<Trans>Firefly Message</Trans>}
            launcherContent={
                <ContactAvatar
                    name={panelTitle}
                    initials={resolveInitials(panelTitle)}
                    avatarUrl={target.avatarUrl}
                    size="md"
                />
            }
            onMinimize={onMinimize}
            onRestore={onRestore}
            onClose={onClose}
        >
            {/* Frame titles name the embedded app, matching DmEmbed's "Firefly Messages". */}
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
