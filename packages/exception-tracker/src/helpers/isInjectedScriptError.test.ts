import { describe, expect, it } from 'vitest';

import { isInjectedScriptError } from '#/helpers/isInjectedScriptError.js';

const pageOrigin = 'https://firefly.social';
const chunk = `${pageOrigin}/_next/static/immutable/chunks/0a1b2c3d4e5f.js`;

function withStack(stack: string, name = 'TypeError', message = 'boom'): Error {
    const error = new Error(message);
    error.name = name;
    error.stack = stack;
    return error;
}

describe('isInjectedScriptError', () => {
    it('matches V8 stacks whose frames are all <anonymous> scripts', () => {
        const stack = 'TypeError: boom\n    at giveSnapshot (<anonymous>:3166:50)\n    at <anonymous>:33:23';
        expect(isInjectedScriptError(withStack(stack), { pageOrigin })).toBe(true);
    });

    it('matches top-level JavaScriptCore code of the page (in-app browser user scripts)', () => {
        expect(isInjectedScriptError(withStack(`global code@${pageOrigin}/post/x/1:1:16`), { pageOrigin })).toBe(true);
        // A page URL may contain "@".
        expect(isInjectedScriptError(withStack(`global code@${pageOrigin}/@alice?tab=1#x:1:2`), { pageOrigin })).toBe(
            true,
        );
    });

    describe('reports errors from inline framework runtimes streamed into the page', () => {
        const page = `${pageOrigin}/en/post/farcaster/0xabc`;

        it.each([
            [
                'V8',
                `TypeError: Cannot read properties of null (reading 'parentNode')\n    at $RV (${page}:1:1702)\n    at ${page}:1:2280`,
            ],
            ['JavaScriptCore', `$RV@${page}:1:1702\n@${page}:1:2280`],
            ['SpiderMonkey', `$RV@${page}:1:1702\nFrameRequestCallback*$RC@${page}:1:900\n@${page}:1:2280`],
        ])('React Fizz $RV reveal in %s', (_engine, stack) => {
            const error = withStack(stack, 'TypeError', "Cannot read properties of null (reading 'parentNode')");
            expect(isInjectedScriptError(error, { pageOrigin })).toBe(false);
        });

        it('treats function-less page frames outside JavaScriptCore global code as ours', () => {
            // V8 and SpiderMonkey print a script's top-level statement like an anonymous function.
            expect(isInjectedScriptError(withStack(`TypeError: boom\n    at ${page}:1:16`), { pageOrigin })).toBe(
                false,
            );
            expect(isInjectedScriptError(withStack(`@${page}:1:16`), { pageOrigin })).toBe(false);
            // A named inline function under global code (e.g. TanStack's $_TSR helpers).
            expect(
                isInjectedScriptError(withStack(`$_TSR.p@${page}:1:40\nglobal code@${page}:1:16`), { pageOrigin }),
            ).toBe(false);
        });
    });

    it('matches extension URLs, ignoring built-in frames', () => {
        const stack = 'run@safari-web-extension://ABC/content.js:1:2\n[native code]';
        expect(isInjectedScriptError(withStack(stack), { pageOrigin })).toBe(true);
    });

    it('does not match when any frame is in one of our scripts', () => {
        expect(
            isInjectedScriptError(withStack(`fn@${chunk}:1:2\nglobal code@${pageOrigin}/:1:1`), { pageOrigin }),
        ).toBe(false);
        expect(
            isInjectedScriptError(withStack(`TypeError: boom\n    at <anonymous>:1:1\n    at fn (${chunk}:1:2)`), {
                pageOrigin,
            }),
        ).toBe(false);
        // Vite assets of apps/wallet.
        expect(isInjectedScriptError(withStack(`fn@${pageOrigin}/assets/index-abc.js:1:2`), { pageOrigin })).toBe(
            false,
        );
    });

    it('does not match frames it cannot attribute', () => {
        // Built-ins only.
        expect(
            isInjectedScriptError(withStack('TypeError: boom\n    at JSON.parse (<anonymous>)'), { pageOrigin }),
        ).toBe(false);
        // Page-like URL without a known page origin, or on another origin.
        expect(isInjectedScriptError(withStack(`global code@${pageOrigin}/signup:1:51`))).toBe(false);
        expect(isInjectedScriptError(withStack('global code@https://other.example/page:1:1'), { pageOrigin })).toBe(
            false,
        );
        // Firefox eval frame of our chunk.
        expect(isInjectedScriptError(withStack(`@${chunk} line 2 > eval:1:5`), { pageOrigin })).toBe(false);
        // Blob worker scripts.
        expect(isInjectedScriptError(withStack(`fn@blob:${pageOrigin}/uuid:1:2`), { pageOrigin })).toBe(false);
    });

    it('treats a stack-less error as injected only when window.onerror had no script URL', () => {
        const parseError = withStack('SyntaxError: Unexpected end of input', 'SyntaxError', 'Unexpected end of input');
        expect(isInjectedScriptError(parseError, { source: '', pageOrigin })).toBe(true);
        expect(isInjectedScriptError(undefined, { source: '', pageOrigin })).toBe(true);
        expect(isInjectedScriptError(parseError, { source: `${pageOrigin}/post/x/1`, pageOrigin })).toBe(false);
        expect(isInjectedScriptError(parseError, { pageOrigin })).toBe(false);
        expect(isInjectedScriptError(undefined, { pageOrigin })).toBe(false);
    });
});
