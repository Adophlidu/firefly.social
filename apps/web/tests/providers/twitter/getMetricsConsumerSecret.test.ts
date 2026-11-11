import { HIDDEN_SECRET } from '@dimensiondev/constants/static';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getMetricsConsumerSecret } from '#/providers/twitter/getMetricsConsumerSecret.js';
import type { SessionPayload } from '#/providers/twitter/SessionPayload.js';

const mocks = vi.hoisted(() => ({ verify: vi.fn() }));

vi.mock('@dimensiondev/envs/web', () => ({
    envs: { internal: { TWITTER_CLIENT_ID: 'ck-firefly', TWITTER_CLIENT_SECRET: 'cs-firefly' }, external: {} },
}));

vi.mock('#/providers/twitter/verifySessionPayload.js', () => ({
    verifyTwitterSessionPayload: mocks.verify,
}));

function payload(overrides: Partial<SessionPayload> = {}): SessionPayload {
    return {
        clientId: '1001',
        consumerKey: 'ck-custom',
        consumerSecret: 'cs-custom',
        accessToken: '1001-token',
        accessTokenSecret: 'token-secret',
        ...overrides,
    };
}

describe('getMetricsConsumerSecret', () => {
    beforeEach(() => {
        mocks.verify.mockReset();
    });

    it('never writes the internal app secret, even with junk tokens', async () => {
        const result = await getMetricsConsumerSecret(
            payload({ consumerKey: 'ck-firefly', consumerSecret: 'cs-firefly', accessToken: 'junk' }),
        );

        expect(result).toBe(HIDDEN_SECRET);
        expect(mocks.verify).not.toHaveBeenCalled();
    });

    it('refuses the internal secret under another consumer key', async () => {
        await expect(getMetricsConsumerSecret(payload({ consumerSecret: 'cs-firefly' }))).resolves.toBeNull();
        expect(mocks.verify).not.toHaveBeenCalled();
    });

    it('writes a custom app secret only after X accepts the credentials', async () => {
        mocks.verify.mockResolvedValue(true);

        await expect(getMetricsConsumerSecret(payload())).resolves.toBe('cs-custom');
        expect(mocks.verify).toHaveBeenCalledWith(payload());
    });

    it('refuses a custom app secret when X rejects the credentials', async () => {
        mocks.verify.mockResolvedValue(false);

        await expect(getMetricsConsumerSecret(payload())).resolves.toBeNull();
    });
});
