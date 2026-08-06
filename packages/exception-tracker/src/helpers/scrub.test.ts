import { describe, expect, it } from 'vitest';

import { scrubHeaders, scrubUrl, truncateValue } from '#/helpers/scrub.js';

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
