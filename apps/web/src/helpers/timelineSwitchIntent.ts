/**
 * Tracks one navigation between home timelines, from the click on a tab or pill until the timeline
 * it leads to is on screen. Those links navigate with `scroll={false}`, so the window scroll is set
 * by the home layout (top) and by the timeline itself (its remembered position); both need to know
 * that the navigation came from a timeline switch and not from back/forward or another link.
 *
 * `pending`: a tab was clicked, the route has not changed yet.
 * `landed`: the route changed to that tab's timeline; the timeline may still be loading.
 */
type TimelineSwitchIntent = { phase: 'pending'; pathname: string; expiresAt: number } | { phase: 'landed' };

/** A click whose navigation never lands must not turn a later, unrelated navigation into a switch. */
const PENDING_TTL_MS = 30_000;

let intent: TimelineSwitchIntent | null = null;

/** A home timeline tab or pill was clicked; `pathname` is the timeline it leads to. */
export function markTimelineSwitch(pathname: string, now = Date.now()) {
    intent = { phase: 'pending', pathname, expiresAt: now + PENDING_TTL_MS };
}

/** The click turned out not to leave the timeline on screen. */
export function cancelTimelineSwitch() {
    intent = null;
}

/** Whether a tab was clicked and its timeline has not been reached yet. */
export function isTimelineSwitchPending(now = Date.now()) {
    return intent?.phase === 'pending' && now <= intent.expiresAt;
}

/**
 * The pathname changed. Returns whether this change is the marked switch arriving at its timeline;
 * a change to anywhere else (a photo opened over the feed, another link) ends the switch.
 */
export function landTimelineSwitch(pathname: string, now = Date.now()) {
    if (intent?.phase === 'pending' && now <= intent.expiresAt && intent.pathname === pathname) {
        intent = { phase: 'landed' };
        return true;
    }
    intent = null;
    return false;
}

/** The timeline a switch landed on is on screen. Returns whether it was reached by a switch. */
export function consumeLandedTimelineSwitch() {
    if (intent?.phase !== 'landed') return false;
    intent = null;
    return true;
}
