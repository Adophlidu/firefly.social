'use client';

import { useEffect, useRef } from 'react';

interface ErudaProps {
    enabled?: boolean;
}

/** The Eruda in-page devtools, for QA inside the native WebView. Render only outside production. */
export function Eruda({ enabled = true }: ErudaProps) {
    const initializedRef = useRef(false);

    useEffect(() => {
        if (!enabled || typeof window === 'undefined' || initializedRef.current) {
            return;
        }

        import('eruda')
            .then((erudaModule) => {
                erudaModule.default.init();
                initializedRef.current = true;
            })
            .catch((error) => {
                console.error('[Eruda] Failed to load:', error);
            });
    }, [enabled]);

    return null;
}
