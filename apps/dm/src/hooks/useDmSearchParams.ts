import { useState } from 'react';

export interface DmSearchParams {
    /** `?to=` — a wallet address to open (or start) a conversation with. */
    targetUserId?: string;
    /** `?channel=` — an existing channel id to open. */
    channelId?: string;
    /** `?tab=` — which inbox filter to select. */
    tab: 'all' | 'unread' | 'requests' | 'hidden';
    /** `?panel=1` — the compact layout the host's floating DM window embeds. */
    isPanel: boolean;
}

export function parseDmSearchParams(search: string): DmSearchParams {
    const params = new URLSearchParams(search);
    const tab = params.get('tab');

    return {
        targetUserId: params.get('to')?.trim() || undefined,
        channelId: params.get('channel')?.trim() || undefined,
        tab: tab === 'unread' || tab === 'requests' || tab === 'hidden' ? tab : 'all',
        isPanel: params.get('panel') === '1',
    };
}

/**
 * The deep-link parameters this app was opened with.
 *
 * Read once, at mount, rather than tracked: every parameter here is an opening instruction, and
 * the app rewrites its own URL with `history.replaceState` as the user navigates (see
 * `dmTargetIntent.ts`), which must not re-trigger the intents. The host changes the target by
 * remounting the iframe with a new `src`, so a fresh mount is exactly when these should be re-read.
 */
export function useDmSearchParams(): DmSearchParams {
    const [params] = useState(() => parseDmSearchParams(typeof window === 'undefined' ? '' : window.location.search));
    return params;
}
