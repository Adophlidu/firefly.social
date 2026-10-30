import { afterEach, describe, expect, it, vi } from 'vitest';

const { invalidateQueries } = vi.hoisted(() => ({ invalidateQueries: vi.fn() }));
vi.mock('#/configs/queryClient.js', () => ({ queryClient: { invalidateQueries } }));
vi.mock('#/providers/firefly/agent/AiQuotaApi.js', () => ({ getAiQuota: vi.fn() }));

afterEach(() => {
    vi.useRealTimers();
});

describe('refreshAiQuota', () => {
    it('refetches at most once a minute and defers the last call instead of dropping it', async () => {
        vi.useFakeTimers();
        const { refreshAiQuota } = await import('#/hooks/useChatAccess.js');

        refreshAiQuota();
        expect(invalidateQueries).toHaveBeenCalledTimes(1);

        refreshAiQuota();
        refreshAiQuota();
        vi.advanceTimersByTime(59_999);
        expect(invalidateQueries).toHaveBeenCalledTimes(1);

        vi.advanceTimersByTime(1);
        expect(invalidateQueries).toHaveBeenCalledTimes(2);

        vi.advanceTimersByTime(60_000);
        expect(invalidateQueries).toHaveBeenCalledTimes(2);
    });

    it('bypasses the throttle when force is set', async () => {
        vi.resetModules();
        invalidateQueries.mockClear();
        vi.useFakeTimers();
        const { refreshAiQuota } = await import('#/hooks/useChatAccess.js');

        refreshAiQuota();
        refreshAiQuota();
        expect(invalidateQueries).toHaveBeenCalledTimes(1);

        refreshAiQuota({ force: true });
        expect(invalidateQueries).toHaveBeenCalledTimes(2);

        refreshAiQuota({ force: true });
        expect(invalidateQueries).toHaveBeenCalledTimes(3);
    });
});
