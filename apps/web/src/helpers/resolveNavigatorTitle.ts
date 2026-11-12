/**
 * The page name the mobile header shows, taken from `document.title`. Titles come in two shapes:
 * `createPageTitle`'s `<name> • <site name>` and the SEO `View <name> on Firefly`. Keeping only
 * the first word (the old behaviour) turned them into "View" or a profile's first name.
 */
export function resolveNavigatorTitle(documentTitle: string) {
    const name = documentTitle.split(' • ')[0].trim();
    return name
        .replace(/^View\s+/, '')
        .replace(/\s+on Firefly(\.Social)?$/, '')
        .trim();
}
