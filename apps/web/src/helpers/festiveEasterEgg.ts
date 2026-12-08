/**
 * Triggers of the snow-globe easter egg: five quick clicks on the sidebar logo, or typing "snow"
 * anywhere outside a text field. Pure state machines so the timing rules are testable.
 */

/** Returns `true` on the click that completes `count` clicks within `windowMs`, then starts over. */
export function createClickStreak(count = 5, windowMs = 2000) {
    let times: number[] = [];
    return (now: number) => {
        times = times.filter((time) => now - time < windowMs);
        times.push(now);
        if (times.length < count) return false;
        times = [];
        return true;
    };
}

/**
 * Returns `true` when the last typed keys spell `word`. A gap longer than `maxGapMs` between keys
 * starts over, so the word has to be typed on purpose, not assembled from scattered shortcuts.
 */
export function createKeySequence(word = 'snow', maxGapMs = 1500) {
    const target = word.toLowerCase();
    let typed = '';
    let last = Number.NEGATIVE_INFINITY;
    return (key: string, now: number) => {
        if (key.length !== 1) {
            typed = '';
            return false;
        }
        if (now - last > maxGapMs) typed = '';
        last = now;
        typed = (typed + key.toLowerCase()).slice(-target.length);
        if (typed !== target) return false;
        typed = '';
        return true;
    };
}

interface KeyLike {
    key: string;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    isComposing?: boolean;
    repeat?: boolean;
}

interface TargetLike {
    tagName?: string;
    isContentEditable?: boolean;
    closest?: (selector: string) => unknown;
}

/** Whether a keydown may feed the "snow" sequence: plain keys, typed outside any editable field. */
export function isEasterEggKey(event: KeyLike, target: TargetLike | null): boolean {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.repeat) return false;
    if (!target) return true;
    if (target.isContentEditable) return false;
    const tag = target.tagName?.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return false;
    return !target.closest?.('[contenteditable=""], [contenteditable="true"], [role="textbox"]');
}

/** Returns `true` when at least `minIntervalMs` passed since the last accepted call. */
export function createRateLimiter(minIntervalMs: number) {
    let last = Number.NEGATIVE_INFINITY;
    return (now: number) => {
        if (now - last < minIntervalMs) return false;
        last = now;
        return true;
    };
}
