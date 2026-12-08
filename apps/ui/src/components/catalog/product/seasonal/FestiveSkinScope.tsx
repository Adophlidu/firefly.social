'use client';

import { applyFestiveSkin } from '@dimensiondev/utils/festiveSkin';
import { memo, type ReactNode, useLayoutEffect, useRef } from 'react';

// How many mounted scopes hold the skin on per document: the main page and each mobile-preview
// iframe count separately, and the attribute goes only when the last scope of a document unmounts.
const holders = new WeakMap<Document, number>();

/**
 * Turns the Christmas skin on for the document this specimen renders in, while it is mounted.
 *
 * The skin's styles are all scoped under `html[data-skin='xmas']` (plus `.dark` / `.light` on the
 * same element), so a wrapper attribute cannot reproduce them. The catalog sets the attribute only
 * while a Seasonal page is open and removes it on navigation, so every other page stays stock. It
 * uses the element's own document so a specimen in the mobile-preview iframe skins that iframe.
 */
export const FestiveSkinScope = memo(function FestiveSkinScope({ children }: { children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const doc = ref.current?.ownerDocument;
        if (!doc) return;
        holders.set(doc, (holders.get(doc) ?? 0) + 1);
        applyFestiveSkin(true, doc.documentElement);
        return () => {
            const count = (holders.get(doc) ?? 1) - 1;
            holders.set(doc, count);
            if (count === 0) applyFestiveSkin(false, doc.documentElement);
        };
    }, []);

    return (
        <div ref={ref} className="contents">
            {children}
        </div>
    );
});
