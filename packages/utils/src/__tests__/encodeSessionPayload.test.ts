import { describe, expect, it } from 'vitest';

import {
    decodeAsciiPayload,
    decodeNoAsciiPayload,
    encodeAsciiPayload,
    encodeNoAsciiPayload,
} from '../encodeSessionPayload';

describe('encodeAsciiPayload / decodeAsciiPayload', () => {
    it('round-trips an ascii-only payload', () => {
        const payload = { id: 'abc', count: 3 };
        const encoded = encodeAsciiPayload(payload);
        expect(decodeAsciiPayload(encoded)).toEqual(payload);
    });
});

describe('encodeNoAsciiPayload / decodeNoAsciiPayload', () => {
    it('round-trips a payload containing non-ascii characters', () => {
        const payload = { name: '火焰社交 🔥', note: 'café' };
        const encoded = encodeNoAsciiPayload(payload);
        expect(decodeNoAsciiPayload(encoded)).toEqual(payload);
    });

    it('round-trips an ascii-only payload too', () => {
        const payload = { id: 'abc' };
        const encoded = encodeNoAsciiPayload(payload);
        expect(decodeNoAsciiPayload(encoded)).toEqual(payload);
    });
});
