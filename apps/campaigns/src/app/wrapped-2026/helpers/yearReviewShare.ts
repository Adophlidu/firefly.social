import { SHARE_URL } from '#/app/wrapped-2026/constants.js';

const DISPLAY_UID = /^\d+$/;

/** Firefly display UID, the public id in `/profile/firefly/:uid`. */
export function parseDisplayUid(value: string | null | undefined) {
    const uid = value?.trim() ?? '';
    return DISPLAY_UID.test(uid) ? uid : null;
}

/** Share links open the campaign URL, with the signed-in account's id as `sid` when there is one. */
export function yearReviewShareUrl(uid: string | null | undefined) {
    const parsed = parseDisplayUid(uid);
    return parsed ? `${SHARE_URL}?sid=${encodeURIComponent(parsed)}` : SHARE_URL;
}
