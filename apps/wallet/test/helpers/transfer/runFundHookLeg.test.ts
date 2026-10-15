import { describe, expect, it, vi } from 'vitest';

import { runFundHookLeg } from '#/helpers/transfer/runFundHookLeg.js';

function mutation() {
    return { mutate: vi.fn(), mutateAsync: vi.fn(async () => ({ ok: true })) };
}

describe('runFundHookLeg', () => {
    it('hands a single leg off to the hook, passing only the success callback', async () => {
        const hook = mutation();
        const onSuccess = vi.fn();
        await expect(runFundHookLeg(hook, 'single', onSuccess)).resolves.toEqual({ status: 'handed-off' });
        expect(hook.mutate).toHaveBeenCalledWith(undefined, { onSuccess });
        expect(hook.mutateAsync).not.toHaveBeenCalled();
    });

    it('calls mutate with no arguments without a callback', async () => {
        const hook = mutation();
        await runFundHookLeg(hook, 'single');
        expect(hook.mutate).toHaveBeenCalledWith();
    });

    it.each(['composite-a', 'composite-b'] as const)('awaits a %s leg', async (role) => {
        const hook = mutation();
        await expect(runFundHookLeg(hook, role)).resolves.toEqual({ status: 'success' });
        expect(hook.mutateAsync).toHaveBeenCalledWith();
        expect(hook.mutate).not.toHaveBeenCalled();

        hook.mutateAsync.mockRejectedValueOnce(new Error('failed'));
        await expect(runFundHookLeg(hook, role)).rejects.toThrow('failed');
    });

    it('passes the variables to an awaited leg', async () => {
        const hook = mutation();
        await runFundHookLeg(hook, 'composite-b', undefined, { baseline: 1n });
        expect(hook.mutateAsync).toHaveBeenCalledWith({ baseline: 1n });
    });
});
