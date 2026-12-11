/**
 * Once-per-week bookkeeping of the "Your week in Perps is ready" nudge, and the guard that keeps it
 * from stacking on top of a trade share prompt.
 */

type NudgeStorage = Pick<Storage, 'getItem' | 'setItem'>;

const STORAGE_KEY_PREFIX = 'firefly:perps:recap-nudge:';

function getStorage(): NudgeStorage | undefined {
    try {
        return typeof window === 'undefined' ? undefined : window.localStorage;
    } catch {
        // Storage is blocked (private mode, embedded contexts).
        return undefined;
    }
}

/** ISO 8601 week of `time` in UTC, e.g. `2026-W50`: weeks start on Monday, week 1 holds the first Thursday. */
export function toIsoWeekKey(time: number): string {
    const date = new Date(time);
    const day = date.getUTCDay() || 7;
    // The Thursday of this week decides which year the week belongs to.
    const thursday = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 4 - day);
    const year = new Date(thursday).getUTCFullYear();
    const week = Math.floor((thursday - Date.UTC(year, 0, 1)) / (7 * 24 * 60 * 60 * 1000)) + 1;
    return `${year}-W${String(week).padStart(2, '0')}`;
}

function toStorageKey(address: string) {
    return `${STORAGE_KEY_PREFIX}${address.toLowerCase()}`;
}

/** Whether `address` has not been nudged in the ISO week of `now` yet. False when storage is unavailable. */
export function shouldNudgePerpsRecap(address: string, now: number, storage = getStorage()): boolean {
    if (!storage) return false;

    try {
        return storage.getItem(toStorageKey(address)) !== toIsoWeekKey(now);
    } catch {
        return false;
    }
}

/** Remembers that `address` was nudged in the ISO week of `now`; one key per address holds the latest week. */
export function rememberPerpsRecapNudge(address: string, now: number, storage = getStorage()) {
    try {
        storage?.setItem(toStorageKey(address), toIsoWeekKey(now));
    } catch {
        // Quota or blocked storage: the nudge may show again, which is harmless.
    }
}

/** How long a share prompt counts as on screen: the snackbar's auto-hide plus a margin for hover pauses. */
export const PERPS_SHARE_PROMPT_ACTIVE_MS = 10_000;

let lastSharePromptAt = Number.NEGATIVE_INFINITY;

/** Called whenever a perps share prompt (open, close or recap) is shown. */
export function notePerpsSharePrompt(now = Date.now()) {
    lastSharePromptAt = now;
}

/** Whether a perps share prompt was shown recently enough to still be on screen. */
export function isPerpsSharePromptActive(now = Date.now()) {
    return now - lastSharePromptAt < PERPS_SHARE_PROMPT_ACTIVE_MS;
}
