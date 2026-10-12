import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchLensNotifications } from '#/providers/lens/lensNotificationApi.js';

const mocks = vi.hoisted(() => ({
    fetchJson: vi.fn(),
    getSessionFromStorage: vi.fn(),
    retryOnAutoRefreshError: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({ getSessionFromStorage: mocks.getSessionFromStorage }));
vi.mock('#/providers/lens/createLensSessionClient.js', () => ({
    retryOnAutoRefreshError: mocks.retryOnAutoRefreshError,
}));

afterEach(() => {
    vi.clearAllMocks();
});

describe('lensNotificationApi', () => {
    it('fetches notifications through the direct Lens GraphQL endpoint', async () => {
        const page = { items: [], pageInfo: { next: 'next-page' } };
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: { notifications: page } });

        await expect(
            fetchLensNotifications({
                orderBy: 'DEFAULT',
                cursor: 'current-page',
                filter: { includeLowScore: false, timeBasedAggregation: false },
            }),
        ).resolves.toBe(page);

        const [[url, init]] = mocks.fetchJson.mock.calls as [[string, RequestInit]];
        const body = JSON.parse(String(init.body)) as {
            operationName: string;
            variables: Record<string, unknown>;
            query: string;
        };
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.method).toBe('POST');
        expect(init.headers).toEqual({ 'X-Access-Token': 'lens-access-token' });
        expect(body.operationName).toBe('FireflyLensNotifications');
        expect(body.variables).toMatchObject({
            request: {
                cursor: 'current-page',
                orderBy: 'DEFAULT',
                filter: { includeLowScore: false, timeBasedAggregation: false },
            },
        });
        expect(body.query).toContain('NotificationRequest!');
        expect(body.query).toContain('fragment FireflyLensPost on Post');
        expect(body.query).toContain('... on TippingPostActionExecuted');
        expect(body.query).toContain('... on SimpleCollectPostActionExecuted');
        expect(body.query).toContain('... on UnknownPostActionExecuted');
        expect(body.query).toContain('post {');
    });
});
