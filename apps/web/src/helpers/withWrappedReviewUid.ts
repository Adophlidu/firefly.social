const WRAPPED_2026 = 'wrapped-2026';
const DISPLAY_UID = /^\d+$/;

/**
 * An event link can carry `/event/wrapped-2026?sid=`. The campaign iframe does not inherit
 * the host query, so the event page copies a numeric display id onto the iframe src as `sid`.
 * The campaign still shows the viewer's own review; the query is kept on the URL.
 */
export function withWrappedReviewUid(iframeSrc: string, activityName: string, sid: string | string[] | undefined) {
    if (activityName !== WRAPPED_2026 || !iframeSrc.startsWith('/')) return iframeSrc;
    const raw = (Array.isArray(sid) ? sid[0] : sid)?.trim() ?? '';
    if (!DISPLAY_UID.test(raw)) return iframeSrc;
    const joiner = iframeSrc.includes('?') ? '&' : '?';
    return `${iframeSrc}${joiner}sid=${encodeURIComponent(raw)}`;
}
