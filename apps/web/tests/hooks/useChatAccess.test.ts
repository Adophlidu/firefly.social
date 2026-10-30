import { afterEach, describe, expect, it, vi } from 'vitest';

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
    it('soft-refreshes by default and force-refreshes when asked', async () => {
        const { refreshAiQuota } = await import('#/hooks/useChatAccess.js');

        refreshAiQuota();
        expect(getQuota).toHaveBeenCalledWith({ force: false });

        refreshAiQuota({ force: true });
        expect(getQuota).toHaveBeenCalledWith({ force: true });
    });

    it('force-refetches through invalidateAiQuota', async () => {
        const { invalidateAiQuota } = await import('#/hooks/useChatAccess.js');
        await invalidateAiQuota();
        expect(getQuota).toHaveBeenCalledWith({ force: true });
    });
});
