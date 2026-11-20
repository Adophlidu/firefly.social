/**
 * Open `Modal`s in opening order. Only the top one is shown: the ones under it stay
 * mounted but hidden, so nested modals never stack their backdrops and the lower
 * one reappears untouched when the top one closes.
 */
let stack: string[] = [];
const listeners = new Set<() => void>();

let lockedScrollY = 0;
/** Whether the current stack applied `lockBodyScroll` (some modals opt out). */
let bodyScrollLocked = false;

function emit() {
    for (const listener of listeners) listener();
}

/**
 * The fixed body reads as `scrollY` 0, so window-scroll virtual lists (the feed) would
 * re-render from the top and flicker. Hide the page's scroll events while locked.
 */
function swallowPageScroll(event: Event) {
    if (event.target === document) event.stopImmediatePropagation();
}

/** One body scroll lock for the whole stack; per-modal locks would read `scrollY` as 0 once nested. */
function lockBodyScroll() {
    if (typeof document === 'undefined') return;
    lockedScrollY = window.scrollY;
    window.addEventListener('scroll', swallowPageScroll, true);
    document.body.style.position = 'fixed';
    document.body.style.top = `-${lockedScrollY}px`;
    document.body.style.width = '100%';
}

function unlockBodyScroll() {
    if (typeof document === 'undefined') return;
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    window.scrollTo(0, lockedScrollY);
    window.removeEventListener('scroll', swallowPageScroll, true);
}

export interface PushModalOptions {
    /**
     * When false, skip the body `position: fixed` lock. Use over window-scroll
     * virtual lists (e.g. /events) where that lock makes `scrollY` read 0 and the list flickers.
     */
    lockScroll?: boolean;
}

/** Puts a modal on top of the stack and returns the function that takes it off. */
export function pushModal(id: string, options?: PushModalOptions) {
    const lockScroll = options?.lockScroll !== false;
    if (!stack.length) {
        if (lockScroll) {
            lockBodyScroll();
            bodyScrollLocked = true;
        } else {
            bodyScrollLocked = false;
        }
    }
    stack = [...stack.filter((x) => x !== id), id];
    emit();

    return () => {
        if (!stack.includes(id)) return;
        stack = stack.filter((x) => x !== id);
        if (!stack.length) {
            if (bodyScrollLocked) unlockBodyScroll();
            bodyScrollLocked = false;
        }
        emit();
    };
}

export function subscribeModalStack(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getTopModal(): string | undefined {
    return stack.at(-1);
}

export function getServerTopModal(): string | undefined {
    return undefined;
}
