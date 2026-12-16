import { useCallback, useEffect, useRef } from 'react';

const STATE_KEY = 'fireflySheet';

function pushEntry() {
    // The spread keeps the router's own fields, which it needs to recognise the entry.
    window.history.pushState({ ...window.history.state, [STATE_KEY]: true }, '');
}

/**
 * Makes the browser's Back close an open sheet instead of leaving the page: opening adds a history
 * entry for the same URL, and closing the sheet any other way takes it out again.
 *
 * The entry follows the open and close events, not a component's mount. The router keeps the last
 * pages alive and mounts their effects again on Back, and an entry pushed then erases Forward.
 */
export function useCloseOnBack(close: () => void) {
    const closeRef = useRef(close);
    const ownsEntryRef = useRef(false);
    const isGoingBackRef = useRef(false);

    useEffect(() => {
        closeRef.current = close;
    }, [close]);

    useEffect(() => {
        const handlePopState = () => {
            if (isGoingBackRef.current) {
                isGoingBackRef.current = false;
                // Opened again before the last entry was gone: what left was the new one.
                if (ownsEntryRef.current) pushEntry();
                return;
            }
            if (!ownsEntryRef.current) return;
            ownsEntryRef.current = false;
            closeRef.current();
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const handleOpenChange = useCallback((open: boolean) => {
        if (open === ownsEntryRef.current) return;
        ownsEntryRef.current = open;
        if (open) {
            pushEntry();
            return;
        }
        // Anything else that navigated meanwhile owns the top entry now; leave it alone.
        if (!window.history.state?.[STATE_KEY]) return;
        isGoingBackRef.current = true;
        window.history.back();
    }, []);

    /** Call before navigating with `router.replace` from the sheet: the new page takes the entry's place. */
    const releaseEntry = useCallback(() => {
        ownsEntryRef.current = false;
    }, []);

    return { handleOpenChange, releaseEntry };
}
