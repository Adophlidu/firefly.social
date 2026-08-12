import { getExceptionTrackerConfig } from '#/config.js';
import { addBreadcrumb } from '#/core/breadcrumbs.js';
import { scrubUrl, truncateValue } from '#/helpers/scrub.js';

const FETCH_WRAPPED = Symbol.for('firefly.exception-tracker.fetchWrapped');
const XHR_OPEN_WRAPPED = Symbol.for('firefly.exception-tracker.xhrOpenWrapped');

interface Disposer {
    dispose(): void;
}

interface AutoBreadcrumbFlags {
    autoNavigation?: boolean;
    autoFetch?: boolean;
    autoXhr?: boolean;
    autoConsole?: boolean;
    autoClick?: boolean;
}

let installed = false;
let disposers: Array<() => void> = [];

/**
 * Installs gated auto-breadcrumb hooks (fetch, xhr, navigation, console.error,
 * optional click). Idempotent and SSR-safe (no-op without `window`).
 * Every hook always calls through to the original and guards its recording in
 * try/catch, so a breadcrumb failure can never break the real request/navigation.
 *
 * Flag defaults (matching the plan): navigation/fetch/xhr/console ON, click OFF.
 */
export function installAutoBreadcrumbHooks(): Disposer {
    if (installed) return { dispose() {} };
    if (typeof window === 'undefined') return { dispose() {} };

    installed = true;
    const flags: AutoBreadcrumbFlags = getExceptionTrackerConfig()?.breadcrumbs ?? {};

    if (flags.autoNavigation !== false) disposers.push(installNavigation());
    if (flags.autoFetch !== false) disposers.push(installFetch());
    if (flags.autoXhr !== false) disposers.push(installXhr());
    if (flags.autoConsole !== false) disposers.push(installConsole());
    if (flags.autoClick === true) disposers.push(installClick());

    return {
        dispose() {
            for (const d of disposers) {
                try {
                    d();
                } catch {
                    /* ignore */
                }
            }

            disposers = [];
            installed = false;
        },
    };
}

// ---------------------------------------------------------------------------
// Navigation: popstate + history.pushState/replaceState patch
// ---------------------------------------------------------------------------

function recordNavigation(toHref: string): void {
    addBreadcrumb({
        type: 'navigation',
        category: 'navigation',
        level: 'info',
        data: { to: scrubUrl(toHref) },
    });
}

function installNavigation(): () => void {
    const onPop = () => recordNavigation(window.location.href);
    window.addEventListener('popstate', onPop);

    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function patchedPushState(data: unknown, unused: string, url?: string | URL | null): void {
        origPush.call(history, data, unused, url);

        try {
            recordNavigation(window.location.href);
        } catch {
            /* ignore */
        }
    };
    history.replaceState = function patchedReplaceState(
        data: unknown,
        unused: string,
        url?: string | URL | null,
    ): void {
        origReplace.call(history, data, unused, url);

        try {
            recordNavigation(window.location.href);
        } catch {
            /* ignore */
        }
    };

    return () => {
        window.removeEventListener('popstate', onPop);
        history.pushState = origPush;
        history.replaceState = origReplace;
    };
}

// ---------------------------------------------------------------------------
// fetch: records on settle AND on reject (network errors are the target case)
// ---------------------------------------------------------------------------

function describeFetchInput(input: RequestInfo | URL): { url: string; method: string } {
    let url: string;
    let method = 'GET';
    if (typeof input === 'string') {
        url = input;
    } else if (input instanceof URL) {
        url = input.href;
    } else {
        url = input.url ?? '<unknown>';
        method = input.method ?? 'GET';
    }
    return { url: scrubUrl(url), method: method.toUpperCase() };
}

function installFetch(): () => void {
    if (typeof window.fetch !== 'function') return () => {};
    const win = window as Window & { [FETCH_WRAPPED]?: boolean };
    if (win[FETCH_WRAPPED]) return () => {};
    win[FETCH_WRAPPED] = true;

    const originalFetch = window.fetch.bind(window);
    const patchedFetch: typeof window.fetch = function patchedFetch(input, init) {
        const { url, method } = describeFetchInput(input);
        const finalMethod = (init?.method ?? method).toUpperCase();
        const promise = originalFetch(input, init);
        // Attach observers without altering the returned promise.
        promise.then(
            (res) => {
                try {
                    addBreadcrumb({
                        type: 'fetch',
                        category: 'fetch',
                        level: res.ok ? 'info' : 'warning',
                        message: `${finalMethod} ${url}`,
                        data: { status: res.status, ok: res.ok },
                    });
                } catch {
                    /* ignore */
                }
            },
            () => {
                // Rejected fetch (DNS/CORS/network/offline) — exactly the case we need.
                try {
                    addBreadcrumb({
                        type: 'fetch',
                        category: 'fetch',
                        level: 'error',
                        message: `${finalMethod} ${url} failed`,
                        data: { status: 'failed' },
                    });
                } catch {
                    /* ignore */
                }
            },
        );
        return promise;
    };
    window.fetch = patchedFetch;

    return () => {
        window.fetch = originalFetch;
        win[FETCH_WRAPPED] = false;
    };
}

// ---------------------------------------------------------------------------
// XMLHttpRequest: stash method+url on open, record on loadend
// ---------------------------------------------------------------------------

const xhrMeta = new WeakMap<XMLHttpRequest, { method: string; url: string }>();

function installXhr(): () => void {
    const proto = XMLHttpRequest.prototype;
    if ((proto as unknown as Record<symbol, boolean>)[XHR_OPEN_WRAPPED]) return () => {};
    (proto as unknown as Record<symbol, boolean>)[XHR_OPEN_WRAPPED] = true;

    const origOpen = proto.open;
    const origSend = proto.send;

    proto.open = function patchedOpen(
        this: XMLHttpRequest,
        method: string,
        url: string | URL,
        async?: boolean,
        username?: string | null,
        password?: string | null,
    ): void {
        xhrMeta.set(this, { method: String(method).toUpperCase(), url: scrubUrl(String(url)) });
        // Forward with the DOM default (async = true) when omitted.
        origOpen.call(this, method, url, async === undefined ? true : async, username ?? null, password ?? null);
    };

    proto.send = function patchedSend(this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null): void {
        const meta = xhrMeta.get(this);
        if (meta) {
            // loadend fires for both success and failure (status 0 on network error).
            this.addEventListener('loadend', () => {
                try {
                    const ok = this.status >= 200 && this.status < 400;
                    addBreadcrumb({
                        type: 'xhr',
                        category: 'xhr',
                        level: ok ? 'info' : 'warning',
                        message: `${meta.method} ${meta.url}`,
                        data: { status: this.status, ok },
                    });
                } catch {
                    /* ignore */
                }
            });
        }
        origSend.call(this, body);
    };

    return () => {
        proto.open = origOpen;
        proto.send = origSend;
        (proto as unknown as Record<symbol, boolean>)[XHR_OPEN_WRAPPED] = false;
    };
}

// ---------------------------------------------------------------------------
// console.error: record the first argument only (message capped 500)
// ---------------------------------------------------------------------------

function installConsole(): () => void {
    if (typeof console === 'undefined' || typeof console.error !== 'function') return () => {};
    const origError = console.error.bind(console);
    console.error = function patchedConsoleError(...args: unknown[]): void {
        try {
            const first = args[0];
            const message = first instanceof Error ? first.message : truncateValue(first, 500);
            addBreadcrumb({
                type: 'console',
                category: 'console',
                level: 'error',
                message,
            });
        } catch {
            /* ignore */
        }

        return origError(...args);
    };
    return () => {
        console.error = origError;
    };
}

// ---------------------------------------------------------------------------
// click: document-level capture delegate (tag + id + testid only — never innerText)
// ---------------------------------------------------------------------------

function installClick(): () => void {
    const onClick = (event: MouseEvent) => {
        try {
            const target = event.target;
            if (!(target instanceof HTMLElement)) return;
            const el = target.closest<HTMLElement>('[data-testid], [id], a, button');
            if (!el) return;
            addBreadcrumb({
                type: 'click',
                category: 'ui.click',
                level: 'info',
                message: el.tagName.toLowerCase(),
                data: {
                    tag: el.tagName.toLowerCase(),
                    id: el.getAttribute('id') ?? undefined,
                    testid: el.getAttribute('data-testid') ?? undefined,
                },
            });
        } catch {
            /* ignore */
        }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
}
