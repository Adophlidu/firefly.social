import { describe, expect, test, vi } from 'vitest';

vi.mock('#/libs/Logger.js', () => ({ logger: { error: vi.fn() } }));

const { FetchError } = await import('#/constants/error.js');

const url = 'https://api.firefly.land/v3/auth/telegram/login';
const response = { status: 400, statusText: '', url } as Response;

describe('FetchError.from', () => {
    test('reports the method from init', () => {
        const error = FetchError.from(new URL(url), { method: 'post' }, response, 'body');
        expect(error.message).toBe(`[fetch] failed to fetch: POST 400  ${url}\nbody`);
    });

    test('reports the method of a Request', () => {
        const error = FetchError.from(new Request(url, { method: 'DELETE' }), undefined, response, '');
        expect(error.message).toContain('DELETE 400');
    });

    test('defaults to GET', () => {
        expect(FetchError.from(url, undefined, response, '').message).toContain('GET 400');
        expect(FetchError.from(new URL(url), {}, response, '').message).toContain('GET 400');
    });
});
