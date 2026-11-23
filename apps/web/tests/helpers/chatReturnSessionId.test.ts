import { describe, expect, test } from 'vitest';

import { returnSessionId } from '#/helpers/chatReturnSessionId.js';

describe('returnSessionId', () => {
    test('keeps a thread id', () => {
        expect(returnSessionId('session-a')).toBe('session-a');
    });

    test.each([undefined, '', 'a/b', 'artifacts', 'recents', 'settings', 'share'])('rejects %j', (value) => {
        expect(returnSessionId(value)).toBeNull();
    });
});
