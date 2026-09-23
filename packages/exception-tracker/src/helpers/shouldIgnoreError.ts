import type { IgnoredErrorPattern } from '#/config.js';
import { getExceptionTrackerConfig } from '#/config.js';

/**
 * Built-in error message patterns to ignore (noise reduction)
 */
const DEFAULT_IGNORED_PATTERNS: IgnoredErrorPattern[] = [
    // Cross-origin script errors (no useful info)
    'Script error.',
    'Script error',

    // ResizeObserver warnings (benign, browser-specific)
    'ResizeObserver loop',
    'ResizeObserver loop limit exceeded',
    'ResizeObserver loop completed with undelivered notifications',

    // Google Analytics/Tag Manager errors
    'google-analytics',
    'googletagmanager',
    'gtag',
    'ga(',

    // Browser extensions / browser internals
    'chrome-extension://',
    'moz-extension://',
    'safari-extension://',
    '__firefox__', // Brave/Firefox iOS browser-internal errors

    // User-cancelled operations
    'AbortError',
    'The user aborted a request',

    // React development mode warnings
    'Warning: ',

    // Network errors during page unload
    'Failed to fetch',

    // Expected business errors
    'TweetUnavailableError',

    // Wallet permission denials (user declined in the wallet extension UI)
    /Permission denied, approve \S+ in Frame to continue/,
];

function getIgnoredPatterns(): IgnoredErrorPattern[] {
    const cfg = getExceptionTrackerConfig();
    const custom = cfg?.ignoredErrors ?? [];
    return [...DEFAULT_IGNORED_PATTERNS, ...custom];
}

/**
 * Checks if error message matches any ignored patterns.
 * Strings use substring match (includes); RegExp uses regex test.
 */
export function shouldIgnoreError(message: string): boolean {
    const patterns = getIgnoredPatterns();
    return patterns.some((pattern) => {
        if (typeof pattern === 'string') {
            return message.includes(pattern);
        }
        return pattern.test(message);
    });
}
