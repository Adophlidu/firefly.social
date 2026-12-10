interface KeyLike {
    key: string;
    altKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
    isComposing?: boolean;
    repeat?: boolean;
}

interface TargetLike {
    tagName?: string;
    isContentEditable?: boolean;
    closest?: (selector: string) => unknown;
}

function isEditableTarget(target: TargetLike | null): boolean {
    if (!target) return false;
    if (target.isContentEditable) return true;
    const tag = target.tagName?.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return !!target.closest?.('[contenteditable=""], [contenteditable="true"], [role="textbox"]');
}

/**
 * Whether a keydown asks to focus the page's search box: `/` typed outside any
 * editable field, or ⌘K / Ctrl+K from anywhere (it types nothing, so a focused
 * field does not block it).
 */
export function isSearchShortcut(event: KeyLike, target: TargetLike | null): boolean {
    if (event.isComposing || event.repeat || event.altKey) return false;
    if (event.key.toLowerCase() === 'k') {
        // Exactly one of the two: ⌘K on macOS, Ctrl+K elsewhere.
        return !!event.metaKey !== !!event.ctrlKey && !event.shiftKey;
    }
    if (event.key !== '/') return false;
    if (event.metaKey || event.ctrlKey) return false;
    return !isEditableTarget(target);
}
