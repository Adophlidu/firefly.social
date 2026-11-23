export type PageSearchParams = Record<string, string | string[] | undefined>;

/** Appends a page's search params (e.g. `ref`, `utm_*`) to a redirect target, minus the `omit` keys. */
export function appendSearchParams(pathname: string, searchParams: PageSearchParams, omit: string[] = []) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
        if (omit.includes(key) || value === undefined) continue;
        for (const item of Array.isArray(value) ? value : [value]) query.append(key, item);
    }
    const search = query.toString();
    return search ? `${pathname}?${search}` : pathname;
}
