import { afterEach, expect, test, vi } from 'vitest';

import { FireflyAuthClient } from '#/FireflyAuthClient.js';
import { encodeAscii } from '#/internal/codec.js';
import { readFireflySnapshot } from '#/internal/storage.js';
import type { JwtPayload, StorageAdapter } from '#/types.js';

function createSession(profileId: string, jwt: JwtPayload) {
    return [
        'Firefly',
        encodeAscii({
            createdAt: 0,
            expiresAt: 0,
            profileId,
            token: `legacy-${profileId}`,
            type: 'Firefly',
        }),
        '',
        '',
        '',
        '',
        encodeAscii(jwt),
    ].join(':');
}

function createStore(profileId: string, jwt: JwtPayload) {
    const session = createSession(profileId, jwt);
    return JSON.stringify({
        state: {
            accounts: [{ session }],
            currentProfileSession: session,
        },
    });
}

afterEach(() => {
    vi.unstubAllGlobals();
});

test('does not write or return an old identity token after storage switches during rotation', async () => {
    let stored = createStore('account-a', {
        accessToken: 'access-a',
        refreshToken: 'refresh-a',
        sessionId: 'session-a',
    });
    const storage: StorageAdapter = {
        getItem: () => stored,
        setItem: (_key, value) => {
            stored = value;
        },
    };
    let releaseRotation!: () => void;
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => {
            await new Promise<void>((resolve) => {
                releaseRotation = resolve;
            });
            return new Response(
                JSON.stringify({
                    data: {
                        access_token_v3: 'rotated-access-a',
                        refresh_token_v3: 'rotated-refresh-a',
                        session_id: 'rotated-session-a',
                    },
                }),
                { status: 200 },
            );
        }),
    );
    const client = new FireflyAuthClient({
        mode: 'web',
        policy: 'jwt',
        storage,
    });

    const refreshA = client.refresh();
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    stored = createStore('account-b', {
        accessToken: 'access-b',
        refreshToken: 'refresh-b',
        sessionId: 'session-b',
    });
    const joinedByB = client.refresh();
    releaseRotation();

    await expect(refreshA).resolves.toBe('access-b');
    await expect(joinedByB).resolves.toBe('access-b');
    const snapshot = readFireflySnapshot({
        config: {
            accessTokenTtlMs: 0,
            debug: false,
            fireflyRootUrl: '',
            headers: {},
            mode: 'web',
            policy: 'jwt',
            proactiveRefreshThresholdMs: 0,
            requestTimeoutMs: 0,
            storage,
            storageKey: 'firefly-state',
        },
        logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
    });
    expect(snapshot).toMatchObject({
        profileId: 'account-b',
        jwt: {
            accessToken: 'access-b',
            refreshToken: 'refresh-b',
        },
    });
});
