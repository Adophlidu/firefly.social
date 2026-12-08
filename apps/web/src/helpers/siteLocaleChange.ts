let changed = false;

/**
 * Records that an embedded campaign wrote a new site locale cookie. Re-rendering the site right away
 * changes the `[locale]` root segment, which remounts the page and reloads the campaign iframe, so
 * the refresh waits until the campaign closes.
 */
export function markSiteLocaleChanged() {
    changed = true;
}

/** Whether a change is waiting for a refresh. Reading it clears it. */
export function takeSiteLocaleChanged() {
    const result = changed;
    changed = false;
    return result;
}
