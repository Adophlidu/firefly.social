const WRAPPED_2026 = 'wrapped-2026';
const DISPLAY_UID = /^\d+$/;

/**
 * The wrapped share link is `/event/wrapped-2026?uid=`. The campaign iframe does not inherit
 * the host query, so the event page copies a numeric display UID onto the iframe src.
 * The campaign still shows the viewer's own review; the query is kept on the URL.
 */
export function withWrappedReviewUid(iframeSrc: string, activityName: string, uid: string | string[] | undefined) {
    if (activityName !== WRAPPED_2026 || !iframeSrc.startsWith('/')) return iframeSrc;
    const raw = (Array.isArray(uid) ? uid[0] : uid)?.trim() ?? '';
    if (!DISPLAY_UID.test(raw)) return iframeSrc;
    const joiner = iframeSrc.includes('?') ? '&' : '?';
    return `${iframeSrc}${joiner}uid=${encodeURIComponent(raw)}`;
}
