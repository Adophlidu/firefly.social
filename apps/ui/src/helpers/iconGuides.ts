/** Set on <html> when the /icons keylines are hidden; globals.css hides [data-icon-guides]. */
const ICON_GUIDES_OFF_CLASS = 'icon-guides-off';

export function readIconGuides(): boolean {
    if (typeof document === 'undefined') return true;
    return !document.documentElement.classList.contains(ICON_GUIDES_OFF_CLASS);
}

export function setIconGuides(visible: boolean): void {
    document.documentElement.classList.toggle(ICON_GUIDES_OFF_CLASS, !visible);
}
