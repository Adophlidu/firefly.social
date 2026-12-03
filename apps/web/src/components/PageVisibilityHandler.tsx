'use client';

import { useEffect } from 'react';

/**
 * Sets data-hidden attribute on <html> when the page is hidden to pause CSS animations
 * and reduce CPU usage while the tab is in the background.
 */
export function PageVisibilityHandler() {
    useEffect(() => {
        const updateVisibility = () => {
            if (document.hidden) {
                document.documentElement.setAttribute('data-hidden', '');
            } else {
                document.documentElement.removeAttribute('data-hidden');
            }
        };

        updateVisibility();
        document.addEventListener('visibilitychange', updateVisibility);
        return () => document.removeEventListener('visibilitychange', updateVisibility);
    }, []);

    return null;
}
