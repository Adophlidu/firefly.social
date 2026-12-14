import { Md5 } from '@dimensiondev/md5';
import { UserRejectionError } from '@dimensiondev/utils/error';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { requestPinCodeHash } from '#/helpers/withPinCodeCheck.js';

const mocks = vi.hoisted(() => ({
    pinCodeEnabled: false,
    status: { enable: true, is_set_pin_code: true } as { enable: boolean; is_set_pin_code: boolean } | undefined,
    runWorkflow: vi.fn(),
    bridgeRequest: vi.fn(),
    inIframe: false,
}));

vi.mock('@dimensiondev/envs/wallet', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@dimensiondev/envs/wallet')>();
    const { STATUS } = await import('@dimensiondev/enums');
    const external = new Proxy(actual.envs.external, {
        get(target, key, receiver) {
            if (key === 'NEXT_PUBLIC_PIN_CODE') return mocks.pinCodeEnabled ? STATUS.Enabled : STATUS.Disabled;
            return Reflect.get(target, key, receiver);
        },
    });
    return { ...actual, envs: { ...actual.envs, external } };
});
vi.mock('@dimensiondev/utils/isRunningInIframe', () => ({ isRunningInIframe: () => mocks.inIframe }));
vi.mock('@dimensiondev/iframe-bridge', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/iframe-bridge')>()),
    iframeBridgeProvider: { request: mocks.bridgeRequest },
}));
vi.mock('#/configs/queryClient.js', () => ({
    queryClient: {
        fetchQuery: async ({ queryFn }: { queryFn: () => Promise<unknown> }) => queryFn(),
        invalidateQueries: vi.fn(),
    },
}));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => ({ getPinCodeStatus: async () => mocks.status }),
}));
vi.mock('#/store/index.js', () => ({ store: { set: vi.fn() } }));
vi.mock('#/helpers/runPinCodeWorkflow.js', () => ({ runPinCodeWorkflow: mocks.runWorkflow }));

beforeEach(() => {
    vi.clearAllMocks();
    mocks.pinCodeEnabled = true;
    mocks.inIframe = true;
    mocks.status = { enable: true, is_set_pin_code: true };
    mocks.runWorkflow.mockResolvedValue('123456');
    mocks.bridgeRequest.mockResolvedValue(undefined);
});

describe('requestPinCodeHash', () => {
    it('answers none at once while the PIN feature is off', async () => {
        mocks.pinCodeEnabled = false;

        await expect(requestPinCodeHash()).resolves.toEqual({ hash: null, reason: 'none' });
        expect(mocks.runWorkflow).not.toHaveBeenCalled();
        expect(mocks.bridgeRequest).not.toHaveBeenCalled();
    });

    it('answers none when the user has not enabled a PIN', async () => {
        mocks.status = { enable: false, is_set_pin_code: false };

        await expect(requestPinCodeHash()).resolves.toEqual({ hash: null, reason: 'none' });
        expect(mocks.runWorkflow).not.toHaveBeenCalled();
    });

    it('opens the panel, prompts and answers the MD5 hash of the PIN', async () => {
        await expect(requestPinCodeHash()).resolves.toEqual({ hash: Md5.hashStr('123456') });

        expect(mocks.bridgeRequest).toHaveBeenCalledWith('firefly_wallet_open', {});
        expect(mocks.runWorkflow).toHaveBeenCalledTimes(1);
    });

    it('reports a dismissed prompt as cancelled instead of throwing', async () => {
        mocks.runWorkflow.mockResolvedValue(null);

        await expect(requestPinCodeHash()).resolves.toEqual({ hash: null, reason: 'cancelled' });
    });

    it('refuses a forced request when the user has no PIN, as withPinCodeCheck does', async () => {
        mocks.status = { enable: false, is_set_pin_code: false };

        // The message is a Lingui string; no locale is active in this suite, so only the rejection is asserted.
        await expect(requestPinCodeHash(true)).rejects.not.toBeInstanceOf(UserRejectionError);
        expect(mocks.runWorkflow).not.toHaveBeenCalled();
    });
});
