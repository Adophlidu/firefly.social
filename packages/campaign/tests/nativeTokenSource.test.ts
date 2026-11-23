import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createNativeTokenSource } from '#/bridge/nativeTokenSource.js';

const requestNativeBridge = vi.hoisted(() => vi.fn());
vi.mock('#/bridge/requestNativeBridge.js', () => ({ requestNativeBridge }));

beforeEach(() => {
    requestNativeBridge.mockReset();
});

describe('createNativeTokenSource', () => {
    it('reads the token from the app on every call', async () => {
        requestNativeBridge.mockResolvedValueOnce('t1').mockResolvedValueOnce({ accessToken: 't2' });
        const source = createNativeTokenSource();

        await expect(source.getAccessToken()).resolves.toBe('t1');
        await expect(source.getAccessToken()).resolves.toBe('t2');
        expect(requestNativeBridge).toHaveBeenCalledTimes(2);
    });

    it('returns null once the app has signed out, dropping the previous token', async () => {
        requestNativeBridge.mockResolvedValueOnce('t1').mockResolvedValueOnce('');
        const source = createNativeTokenSource();

        await expect(source.getAccessToken()).resolves.toBe('t1');
        await expect(source.getAccessToken()).resolves.toBeNull();
    });

    it('refresh asks the app again instead of rotating', async () => {
        requestNativeBridge.mockResolvedValue('t3');
        await expect(createNativeTokenSource().refresh()).resolves.toBe('t3');
    });
});
