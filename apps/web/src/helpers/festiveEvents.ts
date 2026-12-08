import { FESTIVE_BLIZZARD_EVENT, type FestiveBlizzardDetail } from '@dimensiondev/ui/festive/festiveEvents';
import { isFestiveSkinApplied } from '@dimensiondev/utils/festiveSkin';

/**
 * Window events of the Christmas skin's moments. Call sites only dispatch: the listeners live in
 * `FestiveExtras`, which loads only while the skin is on, so outside the season every emitter is a
 * no-op and nothing is downloaded for them.
 */

/** A like succeeded (or was optimistically applied); detail is the icon's centre in viewport px. */
export const FESTIVE_LIKE_EVENT = 'firefly-festive-like';
/** A post, reply or thread was published (not scheduled). */
export const FESTIVE_POST_PUBLISHED_EVENT = 'firefly-festive-post-published';

export interface FestiveLikeDetail {
    x: number;
    y: number;
    /** Diameter of the icon the burst comes out of, in px. */
    size: number;
}

export const FESTIVE_BLIZZARD_DURATION_MS = 6000;

// Set by FestiveExtras while its listeners are attached. Lets a call site keep its own year-round
// effect (the like hearts) until the festive one can actually play, e.g. while its chunk loads.
let effectsMounted = false;

export function setFestiveEffectsMounted(mounted: boolean) {
    effectsMounted = mounted;
}

function canEmit() {
    return typeof window !== 'undefined' && effectsMounted && isFestiveSkinApplied();
}

/**
 * Dispatches the like burst from `element`'s centre. Returns whether the festive effect will play,
 * so the caller can skip its own burst instead of doubling up.
 */
export function emitFestiveLike(element: Element | null | undefined): boolean {
    try {
        if (!element || !canEmit()) return false;
        const rect = element.getBoundingClientRect();
        if (!rect.width && !rect.height) return false;
        const detail: FestiveLikeDetail = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            size: Math.min(rect.width, rect.height) || 20,
        };
        window.dispatchEvent(new CustomEvent<FestiveLikeDetail>(FESTIVE_LIKE_EVENT, { detail }));
        return true;
    } catch {
        return false;
    }
}

export function emitFestivePostPublished() {
    try {
        if (!canEmit()) return;
        window.dispatchEvent(new CustomEvent(FESTIVE_POST_PUBLISHED_EVENT));
    } catch {
        // Decoration only: never let it surface into the publish flow.
    }
}

export function emitFestiveBlizzard(durationMs = FESTIVE_BLIZZARD_DURATION_MS) {
    try {
        if (!canEmit()) return;
        window.dispatchEvent(
            new CustomEvent<FestiveBlizzardDetail>(FESTIVE_BLIZZARD_EVENT, { detail: { durationMs } }),
        );
    } catch {
        // Decoration only.
    }
}
