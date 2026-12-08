/**
 * The seasonal (Christmas) skin shared by apps/web and the embedded apps/wallet.
 *
 * One attribute carries the whole decision: `<html data-skin="xmas">`. Every style of the skin
 * hangs off that selector, the pre-paint script below sets it before the first paint, and
 * `applyFestiveSkin` keeps it current afterwards. Both apps are served from the same origin, so
 * they read the same localStorage payload and never need a bridge message for it.
 */

export const FESTIVE_SKIN = 'xmas';

/** zustand `persist` payload written by apps/web: `{ state: { preference, sound }, version }`. */
export const FESTIVE_SKIN_STORAGE_KEY = 'firefly-festive-skin';

/**
 * QA switch: `localStorage.setItem('firefly-festive-preview', '1')` treats today as in season,
 * so the skin can be checked before it opens. It never overrides a user's `off`.
 */
export const FESTIVE_SKIN_PREVIEW_KEY = 'firefly-festive-preview';

/** Dispatched on `window` after `applyFestiveSkin` changes the attribute. */
export const FESTIVE_SKIN_CHANGE_EVENT = 'firefly-festive-skin-change';

export type FestiveSkinPreference = 'auto' | 'off';

/** In season from December 15 through January 2, in the visitor's local time. */
export function isFestiveSeason(date: Date = new Date()): boolean {
    const month = date.getMonth();
    const day = date.getDate();
    return (month === 11 && day >= 15) || (month === 0 && day <= 2);
}

/**
 * Milliseconds until one second past the next local midnight: when a page that stays open should
 * re-check `isFestiveSeason`. The extra second makes sure the new date has begun when it fires.
 */
export function msUntilNextLocalMidnight(now: Date = new Date()): number {
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    return next.getTime() - now.getTime();
}

function readStorageItem(key: string, storage?: Pick<Storage, 'getItem'>): string | null {
    try {
        const store = storage ?? (typeof localStorage === 'undefined' ? null : localStorage);
        return store?.getItem(key) ?? null;
    } catch {
        return null;
    }
}

export function readFestiveSkinPreference(storage?: Pick<Storage, 'getItem'>): FestiveSkinPreference {
    try {
        const raw = readStorageItem(FESTIVE_SKIN_STORAGE_KEY, storage);
        if (!raw) return 'auto';
        const parsed = JSON.parse(raw) as { state?: { preference?: unknown } };
        return parsed.state?.preference === 'off' ? 'off' : 'auto';
    } catch {
        return 'auto';
    }
}

export function readFestiveSkinPreview(storage?: Pick<Storage, 'getItem'>): boolean {
    return readStorageItem(FESTIVE_SKIN_PREVIEW_KEY, storage) === '1';
}

/** Whether the skin is offered at all right now (the settings entry shows only then). */
export function isFestiveSkinAvailable(input?: { now?: Date; storage?: Pick<Storage, 'getItem'> }): boolean {
    return isFestiveSeason(input?.now) || readFestiveSkinPreview(input?.storage);
}

export function resolveFestiveSkinActive(
    preference: FestiveSkinPreference,
    input?: { now?: Date; storage?: Pick<Storage, 'getItem'> },
): boolean {
    return preference !== 'off' && isFestiveSkinAvailable(input);
}

interface SkinRoot {
    dataset: Record<string, string | undefined>;
}

export function isFestiveSkinApplied(root?: SkinRoot): boolean {
    const target = root ?? (typeof document === 'undefined' ? undefined : document.documentElement);
    return target?.dataset.skin === FESTIVE_SKIN;
}

/** Mirrors the decision onto `<html data-skin>` and tells listeners in this document. */
export function applyFestiveSkin(active: boolean, root?: SkinRoot) {
    const target = root ?? (typeof document === 'undefined' ? undefined : document.documentElement);
    if (!target) return;
    if (isFestiveSkinApplied(target) === active) return;

    if (active) target.dataset.skin = FESTIVE_SKIN;
    else delete target.dataset.skin;

    if (typeof window !== 'undefined') window.dispatchEvent(new Event(FESTIVE_SKIN_CHANGE_EVENT));
}

/**
 * Pre-paint inline script: the same decision as `resolveFestiveSkinActive(readFestiveSkinPreference())`,
 * written without imports so it can run during HTML parsing. A corrupt payload counts as `auto`,
 * like `readFestiveSkinPreference`, so the first paint and the hydrated sync never disagree.
 * Keep the string deterministic: apps/web allows it in the CSP by hash (`FESTIVE_SKIN_INIT_SCRIPT_CSP_HASH`).
 */
export const FESTIVE_SKIN_INIT_SCRIPT = `(function(){try{var n=new Date(),m=n.getMonth(),d=n.getDate(),a=(m===11&&d>=15)||(m===0&&d<=2);if(!a)a=localStorage.getItem('${FESTIVE_SKIN_PREVIEW_KEY}')==='1';if(!a)return;var p=null;try{var s=localStorage.getItem('${FESTIVE_SKIN_STORAGE_KEY}');p=s?JSON.parse(s):null}catch(e){}if(p&&p.state&&p.state.preference==='off')return;document.documentElement.dataset.skin='${FESTIVE_SKIN}'}catch(e){}})();`;

/**
 * sha256 of FESTIVE_SKIN_INIT_SCRIPT in the `script-src` source form; __tests__/festiveSkin.test.ts
 * recomputes it from the script.
 */
export const FESTIVE_SKIN_INIT_SCRIPT_CSP_HASH = "'sha256-Tiqj4AfxWSBeG1JXmWUVL3OKnAUQxk0I1PYQw/pq4C8='";
