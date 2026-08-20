import { useEffect, useState } from 'react';

import { fetchLinkPreview, getCachedLinkPreview, type LinkPreview } from '#/lib/linkPreview.js';

/**
 * Loads worker metadata for one href. Shared module cache means remounts
 * during streaming do not refetch; a miss starts one in-flight request.
 */
export function useLinkPreview(href: string, enabled: boolean): LinkPreview | null {
    const cached = enabled ? getCachedLinkPreview(href) : null;
    const [fetched, setFetched] = useState<{ href: string; preview: LinkPreview | null }>({
        href,
        preview: null,
    });

    useEffect(() => {
        if (!enabled) return;
        if (getCachedLinkPreview(href)) return;

        let cancelled = false;
        void fetchLinkPreview(href).then((preview) => {
            if (!cancelled) setFetched({ href, preview });
        });
        return () => {
            cancelled = true;
        };
    }, [href, enabled]);

    if (!enabled) return null;
    if (cached) return cached;
    return fetched.href === href ? fetched.preview : null;
}
