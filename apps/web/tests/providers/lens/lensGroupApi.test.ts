import { afterEach, describe, expect, it, vi } from 'vitest';

import { GroupsOrderBy, PageSize } from '#/providers/lens/lensEnums.js';
import {
    fetchLensGroupMembers,
    fetchLensGroups,
    fetchLensGroupWithOwner,
    fetchLensGroupWithStats,
} from '#/providers/lens/lensGroupApi.js';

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

function getRequest() {
    const [url, init] = mocks.fetchJson.mock.calls.at(-1) as [string, RequestInit];
    return {
        url,
        body: JSON.parse(String(init.body)) as {
            operationName: string;
            variables: Record<string, unknown>;
            query: string;
        },
    };
}

afterEach(() => {
    vi.clearAllMocks();
});

describe('lensGroupApi', () => {
    it('fetches a group and its member count in one direct request', async () => {
        const result = {
            group: { address: '0x1234', membershipApprovalEnabled: true },
            groupStats: { totalMembers: 23 },
        };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: result });

        await expect(fetchLensGroupWithStats('0x1234')).resolves.toBe(result);

        const { url, body } = getRequest();
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(body.operationName).toBe('FireflyLensGroupWithStats');
        expect(body.variables).toEqual({
            groupRequest: { group: '0x1234' },
            groupStatsRequest: { group: '0x1234' },
        });
        expect(body.query).toContain('membershipApprovalEnabled');
        expect(body.query).toContain('unsatisfiedRules');
    });

    it('fetches a group and its owner profile in one direct request', async () => {
        const result = {
            group: { address: '0x1234' },
            groupStats: { totalMembers: 23 },
            account: { address: '0x5678' },
        };
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.fetchJson.mockResolvedValue({ data: result });

        await expect(fetchLensGroupWithOwner('0x1234', '0x5678')).resolves.toBe(result);

        const { body } = getRequest();
        expect(body.operationName).toBe('FireflyLensGroupWithOwner');
        expect(body.variables).toMatchObject({
            groupRequest: { group: '0x1234' },
            groupStatsRequest: { group: '0x1234' },
            accountRequest: { address: '0x5678' },
        });
        expect(body.query).toContain('fragment FireflyLensProfile on Account');
    });

    it('fetches group pages with filters and pagination', async () => {
        const page = { items: [{ address: '0x1234' }], pageInfo: { next: 'next-page' } };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: { groups: page } });

        await expect(
            fetchLensGroups({
                cursor: 'current-page',
                pageSize: PageSize.Fifty,
                orderBy: GroupsOrderBy.LatestFirst,
                filter: { searchQuery: 'firefly' },
            }),
        ).resolves.toBe(page);

        const { body } = getRequest();
        expect(body.operationName).toBe('FireflyLensGroups');
        expect(body.variables).toEqual({
            request: {
                cursor: 'current-page',
                pageSize: 'FIFTY',
                orderBy: 'LATEST_FIRST',
                filter: { searchQuery: 'firefly' },
            },
        });
    });

    it('fetches a group member page with full profiles', async () => {
        const page = { items: [{ account: { address: '0x5678' } }], pageInfo: { next: null } };
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.fetchJson.mockResolvedValue({ data: { groupMembers: page } });

        await expect(fetchLensGroupMembers({ group: '0x1234', pageSize: PageSize.Fifty })).resolves.toBe(page);

        const { body } = getRequest();
        expect(body.operationName).toBe('FireflyLensGroupMembers');
        expect(body.variables).toMatchObject({ request: { group: '0x1234', pageSize: 'FIFTY' } });
        expect(body.query).toContain('fragment FireflyLensProfile on Account');
    });
});
