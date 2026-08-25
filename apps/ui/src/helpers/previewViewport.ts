import { useEffect, useState } from 'react';

/** Matches the class the pre-hydration script in layout.tsx may add from the cookie. */
export const PREVIEW_MOBILE_CLASS = 'preview-mobile';
export const PREVIEW_VIEWPORT_COOKIE = 'firefly_catalog_viewport';

export function readPreviewMobile(): boolean {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains(PREVIEW_MOBILE_CLASS);
}

export function setPreviewMobile(mobile: boolean): void {
    document.documentElement.classList.toggle(PREVIEW_MOBILE_CLASS, mobile);
    document.cookie = `${PREVIEW_VIEWPORT_COOKIE}=${mobile ? 'mobile' : 'desktop'}; path=/; max-age=31536000`;
}

/** Client-only: SSR and the first paint stay desktop so hydration matches. */
export function usePreviewMobile(): boolean {
    const [mobile, setMobile] = useState(false);

    useEffect(() => {
        const sync = () => setMobile(readPreviewMobile());
        sync();
        const observer = new MutationObserver(sync);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    return mobile;
}
