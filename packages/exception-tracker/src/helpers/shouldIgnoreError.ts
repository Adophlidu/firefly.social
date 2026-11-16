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
    'safari-web-extension://',
    'webkit-masked-url://', // Safari's masked URL for extension scripts
    '__firefox__', // Brave/Firefox iOS browser-internal errors
    "Can't find variable: __gCrWeb", // Chrome iOS browser-internal bridge
    // Extension messaging and content-script globals; our code has none of these names.
    'sendExtensionMessage', // password manager autofill
    'Invalid call to runtime.sendMessage()',
    'standardSelectors',
    "(evaluating 'contentScript",
    // A wallet extension exposes a frozen provider behind a Proxy that breaks the
    // `get` invariant; wagmi's injected connector trips over it reading the provider.
    "'get' on proxy: property 'removeListener' is a read-only and non-configurable data property on the proxy target",
    // X's in-app browser injects a gap-filler script that reads an undefined
    // CONFIG global on iPhone UAs; the ReferenceError is theirs, not ours.
    "Can't find variable: CONFIG",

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

/**
 * Floating iframe-bridge request timeouts, e.g.
 * "[iframe-bridge] request evm_rpc timeout.". As an *unhandled* rejection the
 * promise has no consumer — any caller that cared would have attached a catch —
 * so the timeout has no user-facing consequence. It only measures wallet-SDK
 * background probes against a wallet iframe that cannot respond.
 */
const FLOATING_BRIDGE_TIMEOUT_PATTERN = /\[iframe-bridge\] request \S+ timeout\./;

export function isFloatingBridgeTimeout(message: string): boolean {
    return FLOATING_BRIDGE_TIMEOUT_PATTERN.test(message);
}
