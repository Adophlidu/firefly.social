import { UnauthorizedError } from '@dimensiondev/utils/error';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetchJson } = vi.hoisted(() => ({ fetchJson: vi.fn() }));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson }));

import { createFireflyRequestFetcher } from '#/providers/firefly/FireflyFetcher.js';

describe('createFireflyRequestFetcher', () => {
    beforeEach(() => {
        fetchJson.mockReset();
        fetchJson.mockResolvedValue({ ok: true });
    });

    test('uses only its immutable bearer and disables personalized caching', async () => {
        const fetcher = createFireflyRequestFetcher('token-a');

        await fetcher.fetch(
            'https://api.firefly.land/private',
            {
                headers: new Headers({ Authorization: 'Bearer stale', 'x-test': 'yes' }),
                next: { revalidate: 300 },
            },
            { withSession: true },
        );

        const [, init] = fetchJson.mock.calls[0]!;
        expect(init).toMatchObject({ cache: 'no-store', next: undefined });
        expect(Object.fromEntries(new Headers(init.headers))).toEqual({
            authorization: 'Bearer token-a',
            'x-test': 'yes',
        });
    });

    test('keeps explicit anonymous calls anonymous even when the request has a bearer', async () => {
        const fetcher = createFireflyRequestFetcher('token-a');

        await fetcher.fetch(
            'https://api.firefly.land/public',
            { headers: { Authorization: 'Bearer stale' } },
            { withSession: false },
        );

        const [, init] = fetchJson.mock.calls[0]!;
        expect(new Headers(init.headers).has('Authorization')).toBe(false);
        expect(init.cache).toBeUndefined();
    });

    test('rejects required auth before making a request when no bearer exists', async () => {
        const fetcher = createFireflyRequestFetcher();

        await expect(
            fetcher.fetch('https://api.firefly.land/private', undefined, { withSession: true }),
        ).rejects.toBeInstanceOf(UnauthorizedError);
        expect(fetchJson).not.toHaveBeenCalled();
    });
});
