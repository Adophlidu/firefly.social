import { HIDDEN_SECRET } from '@dimensiondev/constants/static';
import { NextRequest } from 'next/server.js';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import type { MetricsData } from '#/providers/types/Firefly.js';
import { decryptAes256 } from '#/services/crypto.js';

const KEY = 'a'.repeat(64);
const IV = 'b'.repeat(32);

const mocks = vi.hoisted(() => ({ session: vi.fn(), upload: vi.fn(), verify: vi.fn() }));

vi.mock('@dimensiondev/envs/web', () => ({
    envs: {
        internal: { TWITTER_CLIENT_ID: 'ck-firefly', TWITTER_CLIENT_SECRET: 'cs-firefly' },
        external: { NEXT_PUBLIC_PASSCODE_IV: 'b'.repeat(32) },
        shared: {},
    },
}));

vi.mock('#/providers/twitter/createTwitterSessionPayload.js', () => ({
    createTwitterSessionPayloadFromHeaders: mocks.session,
}));

vi.mock('#/providers/firefly/metrics/uploadMetrics.js', () => ({ uploadMetrics: mocks.upload }));

vi.mock('#/providers/twitter/verifySessionPayload.js', () => ({ verifyTwitterSessionPayload: mocks.verify }));

function request() {
    return new NextRequest('http://localhost/api/firefly/upload-twitter-metrics', {
        method: 'POST',
        headers: { Authorization: 'Bearer firefly', 'Content-Type': 'application/json' },
        body: JSON.stringify({
            encryptKey: KEY,
            encryptedPasscode: 'enc',
            metaInfo: {
                platform: 'twitter',
                profileId: '1001',
                profileHandle: 'alice',
                name: 'Alice',
                avatar: '',
                loginTime: '0',
            },
        }),
    });
}

function uploadedBlob() {
    const [, metrics] = mocks.upload.mock.calls[0] as [string, MetricsData[]];
    return JSON.parse(decryptAes256(metrics[0].ciphertext, KEY, IV)) as Record<string, string>;
}

describe('/api/firefly/upload-twitter-metrics', () => {
    beforeAll(async () => {
        await import('#/app/api/firefly/upload-twitter-metrics/route.js');
    }, 60_000);

    beforeEach(() => {
        vi.clearAllMocks();
        mocks.upload.mockResolvedValue({ metrics: [] });
    });

    test('backs up the internal app with the hidden marker, never its secret', async () => {
        // revealPayload has already substituted the env secret by the time the route sees it.
        mocks.session.mockResolvedValue({
            clientId: '1001',
            consumerKey: 'ck-firefly',
            consumerSecret: 'cs-firefly',
            accessToken: 'junk',
            accessTokenSecret: 'junk',
        });
        const { POST } = await import('#/app/api/firefly/upload-twitter-metrics/route.js');

        const response = await POST(request());

        expect(response.status).toBe(200);
        expect(uploadedBlob().consumer_secret).toBe(HIDDEN_SECRET);
        expect(JSON.stringify(mocks.upload.mock.calls)).not.toContain('cs-firefly');
    });

    test('refuses to back up a custom app whose credentials X rejects', async () => {
        mocks.session.mockResolvedValue({
            clientId: '1001',
            consumerKey: 'ck-victim',
            consumerSecret: 'cs-victim-from-redis',
            accessToken: 'junk',
            accessTokenSecret: 'junk',
        });
        mocks.verify.mockResolvedValue(false);
        const { POST } = await import('#/app/api/firefly/upload-twitter-metrics/route.js');

        const response = await POST(request());

        expect(response.status).toBe(401);
        expect(mocks.upload).not.toHaveBeenCalled();
    });

    test('backs up a custom app secret once X accepts the credentials', async () => {
        mocks.session.mockResolvedValue({
            clientId: '1001',
            consumerKey: 'ck-custom',
            consumerSecret: 'cs-custom',
            accessToken: '1001-token',
            accessTokenSecret: 'token-secret',
        });
        mocks.verify.mockResolvedValue(true);
        const { POST } = await import('#/app/api/firefly/upload-twitter-metrics/route.js');

        const response = await POST(request());

        expect(response.status).toBe(200);
        expect(uploadedBlob().consumer_secret).toBe('cs-custom');
    });
});
