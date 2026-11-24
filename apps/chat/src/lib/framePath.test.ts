import { describe, expect, it } from 'vitest';

import { frameParams, threadPath } from '#/lib/framePath.js';

describe('frameParams', () => {
    it('is empty for a standalone load', () => {
        expect(frameParams({ embedded: false, mini: false })).toEqual([]);
    });

    it('keeps the embedded hint', () => {
        expect(frameParams({ embedded: true, mini: false })).toEqual(['embedded=1']);
    });

    it('writes mini together with embedded, even when embedded was not passed', () => {
        expect(frameParams({ embedded: true, mini: true })).toEqual(['embedded=1', 'mini=1']);
        expect(frameParams({ embedded: false, mini: true })).toEqual(['embedded=1', 'mini=1']);
    });
});

describe('threadPath', () => {
    it('leaves a standalone thread without a query', () => {
        expect(threadPath('/chat-iframe', 'abc', { embedded: false, mini: false })).toBe('/chat-iframe/abc');
    });

    it('keeps the embedded hint', () => {
        expect(threadPath('/chat-iframe', 'abc', { embedded: true, mini: false })).toBe('/chat-iframe/abc?embedded=1');
    });

    it('keeps the mini hint', () => {
        expect(threadPath('/chat-iframe', 'abc', { embedded: true, mini: true })).toBe(
            '/chat-iframe/abc?embedded=1&mini=1',
        );
    });
});
