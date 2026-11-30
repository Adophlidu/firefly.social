import { describe, expect, it } from 'vitest';

import {
    redactAndTruncate,
    redactTokens,
    sanitizeTags,
    sanitizeText,
    scrubHeaders,
    scrubUrl,
    truncateValue,
} from '#/helpers/scrub.js';

const JWT = 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJhY2NvdW50X2lkIjoiZTY1ZCJ9.c2lnbmF0dXJlLXZhbHVl_-x';

describe('truncateValue', () => {
    it('passes strings through unchanged when under the limit', () => {
        expect(truncateValue('hello', 500)).toBe('hello');
    });

    it('truncates over-long strings and appends an ellipsis', () => {
        const long = 'x'.repeat(600);
        const out = truncateValue(long, 500);
        expect(out.length).toBe(501); // 500 chars + ellipsis
        expect(out.endsWith('…')).toBe(true);
    });

    it('json-stringifies non-string values', () => {
        expect(truncateValue({ a: 1 })).toBe('{"a":1}');
        expect(truncateValue([1, 2])).toBe('[1,2]');
    });

    it('returns "" for nullish values', () => {
        expect(truncateValue(null)).toBe('');
        expect(truncateValue(undefined)).toBe('');
    });
});

describe('scrubUrl', () => {
    it('strips the query string and fragment from absolute URLs', () => {
        expect(scrubUrl('https://host/v1/x?token=secret#frag')).toBe('https://host/v1/x');
    });

    it('strips the query string from relative URLs', () => {
        expect(scrubUrl('/v1/profile?id=42&q=1')).toBe('/v1/profile');
    });

    it('keeps the URL untouched when there is no query or fragment', () => {
        expect(scrubUrl('/v1/profile')).toBe('/v1/profile');
    });

    it('returns "" for nullish input', () => {
        expect(scrubUrl(null)).toBe('');
        expect(scrubUrl(undefined)).toBe('');
    });
});

describe('sanitizeText', () => {
    it('strips query strings from URLs embedded in error text', () => {
        const text =
            '[fetch] failed to fetch: GET 504  https://firefly.social/api/warpcast/signed-key?token=0xe3640ac6bb0f1f5c966c68b5b955608082def4966a066e9e';
        expect(sanitizeText(text)).toBe(
            '[fetch] failed to fetch: GET 504  https://firefly.social/api/warpcast/signed-key',
        );
    });

    it('redacts long hex values (wallet addresses, seeds), keeping a short prefix', () => {
        expect(sanitizeText('Signer 0x41ec6e97cd5a1777178d25ea8fa0bddcfdc1ae24 was locked')).toBe(
            'Signer 0x41ec6e97…[REDACTED] was locked',
        );
    });

    it('keeps short hex values (selectors, error codes) intact', () => {
        const text = 'error code 3: execution reverted, data: "0xd879e7a4"';
        expect(sanitizeText(text)).toBe(text);
    });

    it('redacts whole signed raw transactions in request bodies', () => {
        const rawTx = '0x71f9026c0184f7c3365484f7c3365483' + 'ab'.repeat(600);
        const text = `Request body: {"method":"eth_sendRawTransaction","params":["${rawTx}"]}`;
        const out = sanitizeText(text);
        expect(out).not.toContain(rawTx.slice(2));
        expect(out).toContain('[REDACTED]');
    });

    it('leaves plain messages and chunk names untouched', () => {
        const text = 'Failed to load chunk /_next/static/immutable/chunks/0xe7f4lhlj7vx.js from module 466520';
        expect(sanitizeText(text)).toBe(text);
    });

    it('keeps the closing paren of stack-trace frames', () => {
        const text = 'at t (https://firefly.social/_next/static/immutable/chunks/a.js:196:21777)';
        expect(sanitizeText(text)).toBe(text);
    });

    it('returns "" for nullish input', () => {
        expect(sanitizeText(null)).toBe('');
        expect(sanitizeText(undefined)).toBe('');
    });
});

describe('scrubHeaders', () => {
    it('redacts sensitive headers and keeps the rest', () => {
        const out = scrubHeaders({
            authorization: 'Bearer abc',
            cookie: 'session=xyz',
            'set-cookie': 'a=b',
            'x-api-key': 'k',
            'content-type': 'application/json',
        });
        expect(out.authorization).toBe('[REDACTED]');
        expect(out.cookie).toBe('[REDACTED]');
        expect(out['set-cookie']).toBe('[REDACTED]');
        expect(out['x-api-key']).toBe('[REDACTED]');
        expect(out['content-type']).toBe('application/json');
    });

    it('is case-insensitive on header names', () => {
        const out = scrubHeaders({ Authorization: 'Bearer abc' });
        expect(out.Authorization).toBe('[REDACTED]');
    });

    it('accepts a Headers instance', () => {
        const h = new Headers();
        h.set('authorization', 'Bearer abc');
        h.set('x-trace', 't');
        const out = scrubHeaders(h);
        expect(out.authorization).toBe('[REDACTED]');
        expect(out['x-trace']).toBe('t');
    });

    it('returns {} for nullish input', () => {
        expect(scrubHeaders(null)).toEqual({});
    });
});

describe('redactTokens', () => {
    it('replaces a JWT inside a serialized query key', () => {
        expect(redactTokens(`["cs2-major","state","${JWT}"]`)).toBe('["cs2-major","state","[REDACTED_JWT]"]');
    });

    it('leaves text without tokens untouched', () => {
        expect(redactTokens('["hidden-tokens"]')).toBe('["hidden-tokens"]');
    });
});

describe('redactAndTruncate', () => {
    it('redacts before truncating so no token prefix survives', () => {
        expect(redactAndTruncate(['state', JWT], 30)).toBe('["state","[REDACTED_JWT]"]');
    });
});

describe('sanitizeTags', () => {
    it('stringifies values and redacts tokens', () => {
        expect(sanitizeTags({ queryKey: `["state","${JWT}"]`, count: 2 })).toEqual({
            queryKey: '["state","[REDACTED_JWT]"]',
            count: '2',
        });
    });
});

describe('sanitizeText tokens', () => {
    it('redacts JWTs in error text', () => {
        expect(sanitizeText(`Bearer ${JWT} rejected`)).toBe('Bearer [REDACTED_JWT] rejected');
    });
});
