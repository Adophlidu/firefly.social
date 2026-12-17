import { EVENT_URL } from '#/app/wrapped-2026/constants.js';

const DISPLAY_UID = /^\d+$/;

/** Firefly display UID, the public id in `/profile/firefly/:uid`. */
export function parseDisplayUid(value: string | null | undefined) {
    const uid = value?.trim() ?? '';
    return DISPLAY_UID.test(uid) ? uid : null;
}

/** Share links always point at the event page, with the signed-in account's UID when there is one. */
export function yearReviewShareUrl(uid: string | null | undefined) {
    const parsed = parseDisplayUid(uid);
    return parsed ? `${EVENT_URL}?uid=${encodeURIComponent(parsed)}` : EVENT_URL;
}
