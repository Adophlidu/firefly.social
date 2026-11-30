import { describe, expect, it } from 'vitest';

import { ExceptionId } from '#/enums.js';
import { classifyError } from '#/helpers/classifyError.js';

describe('classifyError with a UI_CRASH fallback', () => {
    // Messages the route error boundaries received while api.firefly.land was unreachable.
    it.each([
        'All pageable queries failed. (Farcaster: NetworkError)',
        'Failed to fetch https://api.firefly.land/v2/feed/discover/swaps: TypeError: Failed to fetch',
        'Load failed',
    ])('files a network failure as NETWORK_ERROR: %s', (message) => {
        expect(classifyError(new Error(message), ExceptionId.UI_CRASH)).toBe(ExceptionId.NETWORK_ERROR);
    });

    it('keeps a render bug as UI_CRASH', () => {
        expect(classifyError(new ReferenceError('resolveSourceName is not defined'), ExceptionId.UI_CRASH)).toBe(
            ExceptionId.UI_CRASH,
        );
    });

    it('still files chunk and Flight errors under their own ids', () => {
        expect(classifyError(new Error('Loading chunk 123 failed.'), ExceptionId.UI_CRASH)).toBe(
            ExceptionId.CHUNK_LOAD_ERROR,
        );
        expect(classifyError(new Error('Connection closed.'), ExceptionId.UI_CRASH)).toBe(
            ExceptionId.FLIGHT_STREAM_ERROR,
        );
    });
});
