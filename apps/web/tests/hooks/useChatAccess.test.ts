import { afterEach, describe, expect, it, vi } from 'vitest';

import { invalidateAiQuota, refreshAiQuota } from '#/hooks/useChatAccess.js';

const { getQuota } = vi.hoisted(() => ({
    getQuota: vi.fn(async () => ({ totalCredits: '1', usedCredits: '0', remainingCredits: '1' })),
}));

vi.mock('#/providers/firefly/agent/aiQuotaClient.js', () => ({
    aiQuotaClient: {
        getQuota,
        getRedemptions: vi.fn(),
        subscribe: () => () => {},
        getSnapshot: () => ({
            quota: null,
            redemptions: null,
            error: null,
            isLoading: false,
            quotaUpdatedAt: null,
            redemptionsUpdatedAt: null,
        }),
        peekQuota: () => null,
    },
}));

afterEach(() => {
    getQuota.mockClear();
});

describe('refreshAiQuota', () => {
    it('soft-refreshes by default and force-refreshes when asked', () => {
        refreshAiQuota();
        expect(getQuota).toHaveBeenCalledWith({ force: false });

        refreshAiQuota({ force: true });
        expect(getQuota).toHaveBeenCalledWith({ force: true });
    });

    it('force-refetches through invalidateAiQuota', async () => {
        await invalidateAiQuota();
        expect(getQuota).toHaveBeenCalledWith({ force: true });
    });
});
