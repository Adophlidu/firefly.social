/**
 * Where a single stack frame's code lives:
 * - `injected`: provably not one of our script files (see `classifyFrame`).
 * - `builtin`: an engine built-in (`Array.map`, `JSON.parse`); says nothing about the caller.
 * - `app`: anything else, including frames we cannot parse. Any `app` frame keeps the error reported.
 */
type FrameOrigin = 'injected' | 'builtin' | 'app';

interface StackFrame {
    /** Function label as the engine printed it; empty when there is none. */
    name: string;
    location: string;
}

/** Script URLs of browser extensions; Safari masks extension URLs as `webkit-masked-url://hidden/`. */
const EXTENSION_URL =
    /^(?:chrome-extension|moz-extension|safari-extension|safari-web-extension|webkit-masked-url):\/\//;
const SCRIPT_FILE_PATH = /\.[cm]?js$/;
const LINE_COLUMN_SUFFIX = /(?::\d+){1,2}$/;
/** JavaScriptCore's label for a script's top-level code. */
const JSC_TOP_LEVEL = 'global code';

/**
 * Splits a stack into frames, without the message line.
 * - V8: `    at fn (location)` / `    at location`
 * - JavaScriptCore / SpiderMonkey: `fn@location`, `@location`, `global code@location`, `[native code]`
 */
function getFrames(error: Error): StackFrame[] {
    let stack = error.stack ?? '';
    // V8 starts the stack with "<name>: <message>"; the message may span lines.
    const header = String(error);
    if (stack.startsWith(header)) stack = stack.slice(header.length);

    const lines = stack
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

    if (lines.some((line) => line.startsWith('at '))) {
        return lines
            .filter((line) => line.startsWith('at '))
            .map((line) => {
                const body = line.slice(3);
                const match = body.match(/^(.*?) \((.*)\)$/);
                return match ? { name: match[1], location: match[2] } : { name: '', location: body };
            });
    }

    // Function names never contain "@", but a page URL can (`/@alice`), so split on the first one.
    return lines.map((line) => {
        const at = line.indexOf('@');
        return at === -1 ? { name: '', location: line } : { name: line.slice(0, at), location: line.slice(at + 1) };
    });
}

/** True for a same-origin URL that is a page, not a script file: code inline in the document. */
function isPageUrl(location: string, pageOrigin: string | undefined): boolean {
    // Locations with spaces (Firefox `x.js line 2 > eval`) are not plain URLs.
    if (!pageOrigin || !/^https?:\/\/\S+$/.test(location)) return false;

    try {
        const url = new URL(location.replace(LINE_COLUMN_SUFFIX, ''));
        return url.origin === pageOrigin && !SCRIPT_FILE_PATH.test(url.pathname);
    } catch {
        return false;
    }
}

function classifyFrame({ name, location }: StackFrame, pageOrigin: string | undefined): FrameOrigin {
    if (location === '<anonymous>' || location === 'native' || location === '[native code]') return 'builtin';

    // V8 names scripts without a URL (injected via `executeScript`, `new Function`, CDP) `<anonymous>:line:col`.
    if (location.startsWith('<anonymous>:')) return 'injected';
    if (EXTENSION_URL.test(location)) return 'injected';

    // Code inline in the document is not only an in-app browser's: streaming SSR keeps
    // adding our inline scripts after the handlers are installed (React Fizz's
    // $RC/$RV/$RS/$RX boundary reveal, TanStack Start's $_TSR runtime), and browsers
    // attribute them to the page URL too. So a page-URL frame counts as injected only in
    // the shape of the production noise: iOS in-app browsers' WKUserScripts, which
    // JavaScriptCore prints as `global code@<page URL>:1:<col>`. Any named function
    // there is ours ($RV, $RC, ...). V8 (`at <page URL>:1:2`) and SpiderMonkey
    // (`@<page URL>:1:2`) print top-level code like an anonymous function, so they are
    // never treated as injected. Known gap: when a streamed inline script's own
    // top-level statement throws in Safari (e.g. `$_TSR` not defined yet), its only
    // frame is also `global code@<page URL>` and it is dropped; nothing in the frame
    // tells the two apart (both sit on line 1 with small columns).
    if (name === JSC_TOP_LEVEL && isPageUrl(location, pageOrigin)) return 'injected';

    return 'app';
}

/**
 * True when an error was thrown by code that is provably not ours: every stack
 * frame is injected (a script with no URL, an extension URL, or JavaScriptCore
 * top-level code inline in the page) or an engine built-in, and at least one
 * frame is injected. A single frame we cannot attribute keeps the error
 * reported. See `classifyFrame` for why only Safari's inline top-level code
 * counts, and for the one case of ours that it still drops.
 *
 * Without frames, only `window.onerror`'s empty `source` proves the script had
 * no URL (an extension's parse error). A stack-less error whose source is the
 * page URL is still reported: it can be one of Next's streamed inline scripts
 * cut off by a truncated response.
 *
 * @param source `window.onerror`'s script URL; omit it for unhandled rejections.
 * @param pageOrigin `location.origin`, to recognise inline scripts of the page.
 */
export function isInjectedScriptError(
    error: Error | undefined,
    options: { source?: string; pageOrigin?: string } = {},
): boolean {
    const frames = error ? getFrames(error) : [];
    if (frames.length === 0) return options.source === '';

    const origins = frames.map((frame) => classifyFrame(frame, options.pageOrigin));
    return origins.includes('injected') && !origins.includes('app');
}
