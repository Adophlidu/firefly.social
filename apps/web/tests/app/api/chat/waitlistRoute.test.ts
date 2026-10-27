import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { POST as joinWaitlist } from '#/app/api/chat/waitlist/route.js';

const { redis, account } = vi.hoisted(() => ({
    redis: { hashes: new Map<string, Map<string, unknown>>() },
    account: { uid: '42' as string | null },
}));

function hash(key: string) {
    if (!redis.hashes.has(key)) redis.hashes.set(key, new Map());
    return redis.hashes.get(key)!;
}

vi.mock('#/libs/Redis.js', () => {
    const client = {
        hsetnx: async (key: string, field: string, value: unknown) => {
            if (hash(key).has(field)) return 0;
            hash(key).set(field, value);
            return 1;
        },
    };
    return { redisReader: client, redisWriter: client };
});

vi.mock('#/providers/firefly/endpoint/getFireflyUidFromAuthorization.js', async () => {
    const { UnauthorizedError } = await import('@dimensiondev/utils/error');
    const resolve = async () => {
        if (!account.uid) throw new UnauthorizedError('Invalid Firefly token.');
        return { uid: account.uid, connections: undefined };
    };
    return { getFireflyAccountFromAuthorization: resolve };
});

function request(path: string, body?: unknown) {
    return new NextRequest(`http://localhost${path}`, {
        method: 'POST',
        headers: { authorization: 'Bearer token' },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
}

const context = { params: Promise.resolve({}) };

async function json(response: Response) {
    return (await response.json()) as { success: boolean; data?: Record<string, unknown> };
}

beforeEach(() => {
    redis.hashes.clear();
    account.uid = '42';
});

describe('chat waitlist route', () => {
    test('joining the waitlist twice keeps the first application', async () => {
        expect((await json(await joinWaitlist(request('/api/chat/waitlist', {}), context))).data).toEqual({
            joined: true,
        });
        const first = hash('chat:waitlist').get('42');
        expect((await json(await joinWaitlist(request('/api/chat/waitlist', {}), context))).data).toEqual({
            joined: false,
        });
        expect(hash('chat:waitlist').get('42')).toBe(first);
    });

    test('a request without a valid Firefly token is unauthorized', async () => {
        account.uid = null;
        expect((await joinWaitlist(request('/api/chat/waitlist', {}), context)).status).toBe(401);
    });
});
