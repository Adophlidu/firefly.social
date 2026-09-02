import { useEffect, useState } from 'react';

/**
 * The host's notification that its floating DM window was minimized or restored.
 *
 * Mirrors apps/web's `helpers/dmIframe.ts` (`createDmPanelVisibilityMessage`); keep the two in
 * sync. It is a plain postMessage rather than an iframe-bridge RPC because there is nothing to
 * answer — the host tells, this app listens.
 */
const HOST_MESSAGE_SOURCE = 'firefly-host';
const PANEL_VISIBILITY_TYPE = 'dm-panel-visibility';

export function parseDmPanelVisibility(data: unknown): boolean | undefined {
    if (typeof data !== 'object' || data === null) return undefined;
    const message = data as { source?: unknown; type?: unknown; visible?: unknown };
    if (message.source !== HOST_MESSAGE_SOURCE || message.type !== PANEL_VISIBILITY_TYPE) return undefined;
    return typeof message.visible === 'boolean' ? message.visible : undefined;
}

/**
 * Whether the user can actually see this app.
 *
 * A minimized floating window keeps its iframe mounted — the host collapses the frame's height so
 * restoring costs no reload — which means everything here would otherwise keep behaving as if the
 * conversation were on screen: marking messages read, clearing unread counts, holding a realtime
 * subscription. Only the host knows, so it says so.
 *
 * Outside panel mode (the full-page `/messages` embed, or the app opened standalone) this is
 * always true: the host sends nothing, and the surface is as visible as the page itself.
 */
export function useDmPanelVisibility(isPanel: boolean): boolean {
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        if (!isPanel) return;

        const handleMessage = (event: MessageEvent) => {
            // The panel is served same-origin through the host's /dm-iframe rewrite.
            if (event.origin !== window.location.origin) return;
            const visible = parseDmPanelVisibility(event.data);
            if (visible !== undefined) setIsVisible(visible);
        };

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [isPanel]);

    return isPanel ? isVisible : true;
}
