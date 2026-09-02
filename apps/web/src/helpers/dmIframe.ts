/**
 * The host's side of the contract with the standalone DM app (apps/dm), which both DM surfaces —
 * the full-page embed on `/messages` and the floating panel — are built on.
 *
 * Slash-less path, matching the rewrite key in `.next-config/rewrite.config.json`: a trailing
 * slash costs the iframe a 308 redirect on every (re)mount before the rewrite even applies.
 */
export const DM_IFRAME_PATH = '/dm-iframe';

/**
 * Deep links the DM app opens with, forwarded from `/messages` (see apps/dm's
 * `useDmSearchParams`). Everything else on the page's URL stays with the host.
 */
const FORWARDED_PARAMS = ['channel', 'to', 'tab'] as const;

/** The single read the src builder needs, so Next's read-only search params fit as well. */
export interface SearchParamsLike {
    get: (key: string) => string | null;
}

/** `src` for the full-page embed, carrying whatever deep link the host page was opened with. */
export function resolveDmIframeSrc(searchParams: SearchParamsLike): string {
    const forwarded = new URLSearchParams();
    for (const key of FORWARDED_PARAMS) {
        const value = searchParams.get(key)?.trim();
        if (value) forwarded.set(key, value);
    }

    const search = forwarded.toString();
    return search ? `${DM_IFRAME_PATH}?${search}` : DM_IFRAME_PATH;
}

/**
 * `src` for the floating panel:
 *
 * - `panel=1` selects the compact single-conversation layout (collapsed list, thread open).
 * - `to=` names the peer to open — or start — a conversation with.
 *
 * Both are read once, at mount, so a new target has to arrive as a fresh `src`.
 */
export function resolveDmPanelIframeSrc(targetUserId: string): string {
    const params = new URLSearchParams({ panel: '1' });
    const target = targetUserId.trim();
    if (target) params.set('to', target);
    return `${DM_IFRAME_PATH}?${params.toString()}`;
}

/**
 * Host → panel notification that the floating window was minimized or restored.
 *
 * Fire-and-forget rather than an iframe-bridge RPC: there is no answer to wait for, and the
 * bridge's request path addresses one frame per call — this rides on the panel's own iframe
 * reference instead. apps/dm parses the same envelope in `hooks/useDmPanelVisibility.ts`; keep
 * the two in sync.
 */
export const DM_HOST_MESSAGE_SOURCE = 'firefly-host';

export interface DmPanelVisibilityMessage {
    source: typeof DM_HOST_MESSAGE_SOURCE;
    type: 'dm-panel-visibility';
    visible: boolean;
}

export function createDmPanelVisibilityMessage(visible: boolean): DmPanelVisibilityMessage {
    return { source: DM_HOST_MESSAGE_SOURCE, type: 'dm-panel-visibility', visible };
}
