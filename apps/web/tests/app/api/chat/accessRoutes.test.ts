import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { GET as getAccess } from '#/app/api/chat/access/route.js';
import { POST as redeem } from '#/app/api/chat/invite-codes/redeem/route.js';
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
        hexists: async (key: string, field: string) => (hash(key).has(field) ? 1 : 0),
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
    return {
        getFireflyAccountFromAuthorization: resolve,
        getFireflyUidFromAuthorization: async () => (await resolve()).uid,
    };
});

function request(path: string, body?: unknown) {
    return new NextRequest(`http://localhost${path}`, {
        method: body === undefined ? 'GET' : 'POST',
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

describe('chat access routes', () => {
    test('a new account is not whitelisted', async () => {
        expect((await json(await getAccess(request('/api/chat/access'), context))).data).toEqual({
            whitelisted: false,
        });
    });

    test('hard-coded and legacy invite-link accounts stay whitelisted', async () => {
        account.uid = '2296550846';
        expect((await json(await getAccess(request('/api/chat/access'), context))).data?.whitelisted).toBe(true);

        account.uid = '43';
        hash('chat:invites').set('43', { inviterUid: '2296550846', createdAt: 0 });
        expect((await json(await getAccess(request('/api/chat/access'), context))).data?.whitelisted).toBe(true);
    });

    test('a valid code (trimmed) whitelists the caller', async () => {
        const response = await redeem(
            request('/api/chat/invite-codes/redeem', { code: '  FIREFLY-AI-ALPHA ' }),
            context,
        );
        expect((await json(response)).data).toEqual({ redeemed: true });
        expect((await json(await getAccess(request('/api/chat/access'), context))).data?.whitelisted).toBe(true);
    });

    test('a wrong-case or unknown code is rejected without whitelisting', async () => {
        for (const code of ['firefly-ai-alpha', 'NOPE']) {
            const response = await redeem(request('/api/chat/invite-codes/redeem', { code }), context);
            expect((await json(response)).data).toEqual({ redeemed: false });
        }
        expect((await json(await getAccess(request('/api/chat/access'), context))).data?.whitelisted).toBe(false);
    });

    test('an empty code is a bad request', async () => {
        const response = await redeem(request('/api/chat/invite-codes/redeem', { code: '   ' }), context);
        expect(response.status).toBe(400);
    });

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

    test('requests without a valid Firefly token are unauthorized', async () => {
        account.uid = null;
        expect((await getAccess(request('/api/chat/access'), context)).status).toBe(401);
        expect((await redeem(request('/api/chat/invite-codes/redeem', { code: 'x' }), context)).status).toBe(401);
        expect((await joinWaitlist(request('/api/chat/waitlist', {}), context)).status).toBe(401);
    });
});
