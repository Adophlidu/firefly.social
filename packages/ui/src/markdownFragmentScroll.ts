/**
 * In-page markdown hashes (`#user-content-fn-1`) must not become
 * `location.hash`. Chat lives in a nested overflow scroller inside an iframe;
 * native fragment navigation scrolls the iframe document (or the host page)
 * instead of that scroller, so the thread jumps to the top.
 */

export function isMarkdownFragmentHref(href: string): boolean {
    return href.startsWith('#') && href.length > 1 && !href.startsWith('#/');
}

function nearestScrollParent(node: HTMLElement): HTMLElement | null {
    let current = node.parentElement;
    while (current) {
        const overflowY = getComputedStyle(current).overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll') && current.scrollHeight > current.clientHeight + 1) {
            return current;
        }
        current = current.parentElement;
    }

    return null;
}

export function handleMarkdownFragmentClick(event: { preventDefault: () => void }, href: string): boolean {
    if (!isMarkdownFragmentHref(href)) return false;
    event.preventDefault();
    if (typeof document === 'undefined') return true;

    const id = decodeURIComponent(href.slice(1));
    if (id === '') return true;
    const target = document.getElementById(id);
    if (!target) return true;

    const scroller = nearestScrollParent(target);
    if (!scroller) {
        target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        return true;
    }

    const nextTop =
        scroller.scrollTop + (target.getBoundingClientRect().top - scroller.getBoundingClientRect().top) - 12;
    scroller.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' });
    return true;
}
