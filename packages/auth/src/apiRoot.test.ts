import { afterEach, expect, test, vi } from 'vitest';

import { FIREFLY_API_ROOT_STORAGE_KEY, publishFireflyApiRoot, resolveFireflyApiRoot } from '#/apiRoot.js';
import { FireflyAuthClient } from '#/FireflyAuthClient.js';
import { encodeAscii } from '#/internal/codec.js';
import type { StorageAdapter } from '#/types.js';

function createStorage(initial: Record<string, string> = {}) {
    const values = new Map(Object.entries(initial));
    const storage: StorageAdapter = {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => {
            values.set(key, value);
        },
    };
    return { storage, values };
}

function createSessionStore() {
    const session = [
        'Firefly',
        encodeAscii({ createdAt: 0, expiresAt: 0, profileId: 'account-a', token: 'legacy-a', type: 'Firefly' }),
        '',
        '',
        '',
        '',
        encodeAscii({ accessToken: 'access-a', refreshToken: 'refresh-a', sessionId: 'session-a' }),
    ].join(':');
    return JSON.stringify({ state: { accounts: [{ session }], currentProfileSession: session } });
}

afterEach(() => {
    vi.unstubAllGlobals();
});

test('publishes and resolves a Firefly API root', () => {
    const { storage } = createStorage();
    expect(resolveFireflyApiRoot('https://api.firefly.land', storage)).toBe('https://api.firefly.land');

    publishFireflyApiRoot('https://api-dev.firefly.land', storage);
    expect(resolveFireflyApiRoot('https://api.firefly.land', storage)).toBe('https://api-dev.firefly.land');
});

test('ignores roots outside the Firefly APIs', () => {
    const { storage, values } = createStorage({ [FIREFLY_API_ROOT_STORAGE_KEY]: 'https://evil.example' });
    expect(resolveFireflyApiRoot('https://api.firefly.land', storage)).toBe('https://api.firefly.land');

    publishFireflyApiRoot('https://evil.example/', storage);
    expect(values.get(FIREFLY_API_ROOT_STORAGE_KEY)).toBe('https://evil.example');
});

test('falls back when storage is missing or throws', () => {
    const throwing: StorageAdapter = {
        getItem: () => {
            throw new Error('blocked');
        },
        setItem: () => {
            throw new Error('blocked');
        },
    };
    expect(resolveFireflyApiRoot('https://api-dev.firefly.land', null)).toBe('https://api-dev.firefly.land');
    expect(resolveFireflyApiRoot('https://api-dev.firefly.land', throwing)).toBe('https://api-dev.firefly.land');
    expect(() => publishFireflyApiRoot('https://api.firefly.land', throwing)).not.toThrow();
});

test('rotates against the root URL resolved at request time', async () => {
    let root = 'https://api.firefly.land';
    let stored = createSessionStore();
    const storage: StorageAdapter = {
        getItem: () => stored,
        setItem: (_key, value) => {
            stored = value;
        },
    };
    const fetchMock = vi.fn(
        async () =>
            new Response(
                JSON.stringify({
                    data: { access_token_v3: 'rotated', refresh_token_v3: 'rotated-refresh', session_id: 's' },
                }),
            ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const client = new FireflyAuthClient({ mode: 'web', policy: 'jwt', storage, fireflyRootUrl: () => root });

    root = 'https://api-dev.firefly.land';
    await client.refresh();

    expect(fetchMock).toHaveBeenCalledWith('https://api-dev.firefly.land/v3/auth/refreshJWT', expect.anything());
});
