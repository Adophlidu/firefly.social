import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { captureException, ExceptionId } from '#/core/captureException.js';
import { initGlobalErrorHandlers } from '#/core/globalHandlers.js';

vi.mock('#/core/captureException.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/core/captureException.js')>()),
    captureException: vi.fn(),
}));
// Breadcrumb hooks patch fetch/console; irrelevant to what gets reported.
vi.mock('#/core/autoBreadcrumbs.js', () => ({ installAutoBreadcrumbHooks: vi.fn() }));

const PAGE_ORIGIN = 'https://firefly.social';
const PAGE_URL = `${PAGE_ORIGIN}/post/x/1890000000000000000`;
const CHUNK = `${PAGE_ORIGIN}/_next/static/immutable/chunks/0a1b2c3d4e5f.js`;

type OnError = (event: string, source?: string, lineno?: number, colno?: number, error?: Error) => boolean;

const fakeLocation = Object.assign(new URL(PAGE_URL), { reload: vi.fn() });
const fakeWindow = Object.assign(new EventTarget(), { onerror: null as OnError | null, location: fakeLocation });

/** Builds an Error whose `stack` is exactly what the browser produced. */
function makeError(name: string, message: string, stack: string): Error {
    const error = new Error(message);
    error.name = name;
    error.stack = stack;
    return error;
}

/** Mirrors the browser: window.onerror gets `"Uncaught " + name + ": " + message` plus the script URL. */
function throwFromScript(error: Error, source: string, lineno = 1, colno = 1): void {
    fakeWindow.onerror?.(`Uncaught ${error.name}: ${error.message}`, source, lineno, colno, error);
}

function rejectWith(reason: unknown): void {
    fakeWindow.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason }));
}

function reportedMessages(): string[] {
    return vi.mocked(captureException).mock.calls.map(([, error]) => (error as Error).message);
}

beforeAll(() => {
    vi.stubGlobal('window', fakeWindow);
    vi.stubGlobal('location', fakeLocation);
    // Chunk-load recovery keeps its once-per-cycle guard in sessionStorage.
    const storage = new Map<string, string>();
    vi.stubGlobal('sessionStorage', {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
    });
    vi.stubGlobal('document', { visibilityState: 'visible' });
    vi.spyOn(console, 'info').mockImplementation(() => {});
    initGlobalErrorHandlers();
});

afterAll(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

beforeEach(() => {
    vi.mocked(captureException).mockClear();
});

describe('injected-script errors are dropped', () => {
    it('drops a snapshot extension error whose frames are all <anonymous>', () => {
        const message = "Cannot read properties of undefined (reading 'appendChild')";
        throwFromScript(
            makeError(
                'TypeError',
                message,
                [
                    `TypeError: ${message}`,
                    '    at cloneAndExpandShadowRoots (<anonymous>:2997:17)',
                    '    at giveSnapshot (<anonymous>:3166:50)',
                    '    at handlePageLoad (<anonymous>:33:23)',
                ].join('\n'),
            ),
            PAGE_URL,
            2997,
            17,
        );
        expect(captureException).not.toHaveBeenCalled();
    });

    it('drops an in-app wallet browser inline script that runs as global code of the page', () => {
        throwFromScript(
            makeError(
                'TypeError',
                "undefined is not an object (evaluating 'window.ethereum.selectedAddress = undefined')",
                `global code@${PAGE_URL}:1:16`,
            ),
            PAGE_URL,
            1,
            16,
        );
        expect(captureException).not.toHaveBeenCalled();
    });

    it('drops an injected og:type reader on the signup page', () => {
        throwFromScript(
            makeError(
                'TypeError',
                `null is not an object (evaluating 'document.querySelector("meta[property='og:type']").content')`,
                `global code@${PAGE_ORIGIN}/signup:1:51`,
            ),
            `${PAGE_ORIGIN}/signup`,
            1,
            51,
        );
        expect(captureException).not.toHaveBeenCalled();
    });

    it('drops a stack-less parse error from a script with no URL', () => {
        throwFromScript(
            makeError('SyntaxError', 'Unexpected end of input', 'SyntaxError: Unexpected end of input'),
            '',
            0,
            0,
        );
        expect(captureException).not.toHaveBeenCalled();
    });

    it('drops frames from extension and masked Safari extension URLs', () => {
        throwFromScript(
            makeError(
                'TypeError',
                "undefined is not an object (evaluating 'e.detail.id')",
                'onMessage@webkit-masked-url://hidden/:2:3401\n[native code]',
            ),
            'webkit-masked-url://hidden/',
        );
        rejectWith(
            makeError(
                'TypeError',
                "Cannot read properties of null (reading 'id')",
                [
                    "TypeError: Cannot read properties of null (reading 'id')",
                    '    at handle (chrome-extension://abcdefghijklmnop/content.js:10:5)',
                    '    at Array.forEach (<anonymous>)',
                ].join('\n'),
            ),
        );
        expect(captureException).not.toHaveBeenCalled();
    });
});

describe('extension message signatures are dropped', () => {
    it.each([
        `undefined is not an object (evaluating '(yield this.sendExtensionMessage("getUrlAutofillTargetingRules")).result')`,
        "undefined is not an object (evaluating 'n.standardSelectors')",
        'Invalid call to runtime.sendMessage(). Tab not found.',
        "Can't find variable: __gCrWeb",
        "undefined is not an object (evaluating 'contentScript.isEnabled')",
        "'get' on proxy: property 'removeListener' is a read-only and non-configurable data property on the proxy target but the proxy did not return its actual value (expected 'function removeListener() { [native code] }' but got 'function () { [native code] }')",
    ])('drops %s', (message) => {
        // The stacks point into our bundle (wagmi's connector, or unknown), so only the message identifies them.
        const error = makeError('TypeError', message, `getProvider@${CHUNK}:1:2345`);
        throwFromScript(error, CHUNK);
        rejectWith(error);
        expect(captureException).not.toHaveBeenCalled();
    });
});

describe('Event rejection reasons', () => {
    it('describes the event type and the element that fired it instead of {"isTrusted":true}', () => {
        const script = Object.assign(new EventTarget(), {
            tagName: 'SCRIPT',
            src: 'https://challenges.cloudflare.com/turnstile/v0/api.js',
        });
        const event = new Event('error');
        script.dispatchEvent(event);

        rejectWith(event);

        expect(captureException).toHaveBeenCalledTimes(1);
        expect(vi.mocked(captureException).mock.calls[0][0]).toBe(ExceptionId.UNHANDLED_REJECTION);
        expect(reportedMessages()[0]).toBe(
            'Event (type=error, target=script, url=https://challenges.cloudflare.com/turnstile/v0/api.js)',
        );
    });

    it('names a non-element target by its constructor', () => {
        class FakeSocket extends EventTarget {}
        const event = new Event('close');
        new FakeSocket().dispatchEvent(event);

        rejectWith(event);

        expect(reportedMessages()).toEqual(['Event (type=close, target=FakeSocket)']);
    });

    it('describes an event that was never dispatched', () => {
        rejectWith(new Event('abort'));
        expect(reportedMessages()).toEqual(['Event (type=abort)']);
    });

    it('falls back to the event type when reading the target throws', () => {
        // Like a cross-origin WindowProxy, whose properties throw SecurityError.
        const crossOrigin = new EventTarget();
        Object.defineProperty(crossOrigin, 'tagName', {
            get() {
                throw new Error('SecurityError: Blocked a frame from accessing a cross-origin frame.');
            },
        });
        const event = new Event('message');
        crossOrigin.dispatchEvent(event);

        rejectWith(event);

        expect(reportedMessages()).toEqual(['Event (type=message)']);
    });
});

describe('app errors are still reported', () => {
    it('reports a V8 error with a frame in our chunks, even when other frames are injected', () => {
        const message = "Cannot read properties of undefined (reading 'map')";
        throwFromScript(
            makeError(
                'TypeError',
                message,
                [
                    `TypeError: ${message}`,
                    `    at PostList (${CHUNK}:1:20345)`,
                    '    at Array.map (<anonymous>)',
                    '    at injected (<anonymous>:12:3)',
                ].join('\n'),
            ),
            CHUNK,
            1,
            20345,
        );
        expect(reportedMessages()).toEqual([message]);
    });

    it('reports Safari and Firefox fn@url:line:col frames in our chunks', () => {
        throwFromScript(
            makeError(
                'TypeError',
                "undefined is not an object (evaluating 'a.b')",
                `render@${CHUNK}:1:999\n[native code]`,
            ),
            CHUNK,
        );
        rejectWith(makeError('TypeError', 'a.b is undefined', `render@${CHUNK}:1:999\n@${CHUNK}:1:12`));
        expect(reportedMessages()).toEqual(["undefined is not an object (evaluating 'a.b')", 'a.b is undefined']);
    });

    it('reports the wallet connector errors that only mention generic messages', () => {
        rejectWith(makeError('TypeError', '(intermediate value).map is not a function', `getAccounts@${CHUNK}:1:4321`));
        expect(reportedMessages()).toEqual(['(intermediate value).map is not a function']);
    });

    it('reports a stack-less error whose script URL is the page, which may be a truncated inline Next.js script', () => {
        throwFromScript(
            makeError('SyntaxError', 'Unexpected end of input', 'SyntaxError: Unexpected end of input'),
            PAGE_URL,
            1,
            51234,
        );
        expect(reportedMessages()).toEqual(['Unexpected end of input']);
    });

    it('reports a rejection without a stack', () => {
        rejectWith('plain string rejection');
        rejectWith(makeError('Error', 'no stack', ''));
        expect(reportedMessages()).toEqual(['plain string rejection', 'no stack']);
    });

    it('reports frames that only point at built-ins', () => {
        rejectWith(
            makeError(
                'SyntaxError',
                'Unexpected token',
                'SyntaxError: Unexpected token\n    at JSON.parse (<anonymous>)',
            ),
        );
        expect(reportedMessages()).toEqual(['Unexpected token']);
    });

    it('reports page-path frames from another origin and Firefox eval frames of our chunks', () => {
        rejectWith(makeError('TypeError', 'x is undefined', '@https://other.example/embed:1:5'));
        rejectWith(makeError('TypeError', 'y is undefined', `@${CHUNK} line 2 > eval:1:5`));
        expect(reportedMessages()).toEqual(['x is undefined', 'y is undefined']);
    });

    it('keeps chunk-load errors reported even with an injected-looking stack', () => {
        throwFromScript(
            makeError(
                'ChunkLoadError',
                'Loading chunk 123 failed.',
                'ChunkLoadError: Loading chunk 123 failed.\n    at <anonymous>:1:1',
            ),
            PAGE_URL,
        );
        expect(vi.mocked(captureException).mock.calls.map(([id]) => id)).toEqual([ExceptionId.CHUNK_LOAD_ERROR]);
    });
});

describe('aborted requests are dropped', () => {
    it('drops an AbortError rejection whose message does not name the error', () => {
        rejectWith(
            makeError('AbortError', 'signal is aborted without reason', 'AbortError: signal is aborted without reason'),
        );
        expect(reportedMessages()).toEqual([]);
    });
});
