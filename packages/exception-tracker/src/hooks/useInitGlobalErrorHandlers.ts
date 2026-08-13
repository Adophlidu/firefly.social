'use client';

import { useEffect } from 'react';

import { initGlobalErrorHandlers } from '#/core/globalHandlers.js';

/**
 * Installs global error handlers (window.onerror, unhandledrejection, resource errors).
 * Safe to call from multiple components - handlers are only initialized once.
 */
export function useInitGlobalErrorHandlers(): void {
    useEffect(() => {
        initGlobalErrorHandlers();
    }, []);
}
