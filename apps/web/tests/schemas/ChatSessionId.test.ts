import { describe, expect, it } from 'vitest';

import { ChatSessionId } from '#/schemas/ChatSessionId.js';

describe('ChatSessionId', () => {
    it.each(['s1', 'ses-1', '8f1c2d3e-4a5b-6c7d-8e9f-0a1b2c3d4e5f', 'V1StGXR8_Z5jdHi6B-myT', 'a'.repeat(128)])(
        'accepts the opaque id %s',
        (id) => {
            expect(ChatSessionId.safeParse(id).success).toBe(true);
        },
    );

    it.each([
        '',
        'a'.repeat(129),
        '../sessions',
        'abc/def',
        'abc?archived=true',
        'abc#frag',
        'abc def',
        'abc%2Fdef',
        'abc\n',
        'sessión',
    ])('rejects %j', (id) => {
        expect(ChatSessionId.safeParse(id).success).toBe(false);
    });
});
