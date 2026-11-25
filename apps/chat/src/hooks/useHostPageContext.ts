import { useEffect, useState } from 'react';

import { useHostMessage } from '#/hooks/useHostMessage.js';
import {
    type HostPageContext,
    isHostPageContextMessage,
    parseHostPageContext,
    requestHostPageContext,
} from '#/lib/iframeBridge.js';

/**
 * The entity on the host page while `enabled`, or `null`. Asks once enabled
 * and keeps the host's later pushes (it re-sends on navigation). Hosts that
 * never answer, like the full-page chat, leave this `null`.
 */
export function useHostPageContext(enabled: boolean): HostPageContext | null {
    const [context, setContext] = useState<HostPageContext | null>(null);

    useHostMessage(isHostPageContextMessage, (data) => setContext(parseHostPageContext(data.context)), enabled);

    // Registered after the listener above, so the reply cannot arrive before anyone listens.
    useEffect(() => {
        if (!enabled) return;
        requestHostPageContext();
        // A later re-enable asks again rather than showing a stale entity.
        return () => setContext(null);
    }, [enabled]);

    return enabled ? context : null;
}
