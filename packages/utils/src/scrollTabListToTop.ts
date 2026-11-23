const SCROLLABLE_OVERFLOW = /^(auto|scroll|overlay)$/;

function isVerticallyScrollable(element: Element) {
    if (element.scrollHeight - element.clientHeight <= 1) return false;
    return SCROLLABLE_OVERFLOW.test(getComputedStyle(element).overflowY);
}

/**
 * Re-selecting the active tab jumps its list back to the top. A tab and its list share the
 * same scroll container (the page, a modal body, a side panel), so this resets the nearest
 * vertically scrollable ancestor of the tab, or the window when there is none.
 */
export function scrollTabListToTop(tab: Element | null | undefined) {
    if (typeof window === 'undefined') return;

    let node = tab?.parentElement ?? null;
    while (node && node !== document.body && node !== document.documentElement) {
        if (isVerticallyScrollable(node)) {
            node.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }
        node = node.parentElement;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
}

interface TabClickEvent {
    button: number;
    metaKey: boolean;
    ctrlKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
    defaultPrevented: boolean;
    currentTarget: Element | null;
    preventDefault(): void;
}

/**
 * Click handler for a tab that is already active: cancels the same-URL navigation a link tab
 * would start and scrolls the list to the top, or runs `onReselect` instead when given.
 * Modified clicks (new tab, new window) are left alone.
 */
export function handleTabReselect(event: TabClickEvent, onReselect?: () => void) {
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (onReselect) onReselect();
    else scrollTabListToTop(event.currentTarget);
}
