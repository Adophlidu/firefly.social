import { IframeBridgeMethod } from '@dimensiondev/iframe-bridge';
import { UserRejectionError } from '@dimensiondev/utils/error';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { FireflyApiDataError } from '#/constants/error.js';
import { PinCodeCancelledError, requestWalletPinCodeHash } from '#/providers/firefly/cards/requestWalletPinCodeHash.js';
import { withWalletPinCode } from '#/providers/firefly/cards/withWalletPinCode.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

const mocks = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock('@dimensiondev/iframe-bridge', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/iframe-bridge')>()),
    iframeBridgeProvider: { request: mocks.request },
}));

const PIN_REQUIRED = new FireflyApiDataError('privy_code_hash required', 2653, undefined, 401);

beforeEach(() => {
    vi.clearAllMocks();
    useFireflyWalletStore.getState().setIsAuthorized(true);
    useGlobalState.getState().updateFireflyWalletIsOpen(false);
    mocks.request.mockResolvedValue({ hash: null, reason: 'none' });
});

describe('requestWalletPinCodeHash', () => {
    test('asks the wallet iframe with a timeout long enough for a person to type', async () => {
        mocks.request.mockResolvedValue({ hash: 'md5' });

        await expect(requestWalletPinCodeHash()).resolves.toBe('md5');

        expect(mocks.request).toHaveBeenCalledWith(
            IframeBridgeMethod.FIREFLY_WALLET_REQUEST_PIN_CODE_HASH,
            { forceRequired: false },
            { targetIframeId: FIREFLY_WALLET_IFRAME_ID, timeoutMs: 10 * 60 * 1000 },
        );
    });

    test('answers null without asking while the wallet iframe has not announced itself', async () => {
        useFireflyWalletStore.getState().setIsAuthorized(false);

        await expect(requestWalletPinCodeHash()).resolves.toBeNull();
        expect(mocks.request).not.toHaveBeenCalled();
    });

    test('answers null when the PIN feature is off or the user has no PIN', async () => {
        await expect(requestWalletPinCodeHash()).resolves.toBeNull();
    });

    test('a dismissed prompt is a user rejection', async () => {
        mocks.request.mockResolvedValue({ hash: null, reason: 'cancelled' });

        const promise = requestWalletPinCodeHash({ forceRequired: true });
        await expect(promise).rejects.toBeInstanceOf(PinCodeCancelledError);
        await expect(promise).rejects.toBeInstanceOf(UserRejectionError);
        expect(mocks.request.mock.calls[0]?.[1]).toEqual({ forceRequired: true });
    });

    test('counts the request in the wallet store while the prompt is up', async () => {
        let during = 0;
        mocks.request.mockImplementation(async () => {
            during = useFireflyWalletStore.getState().pendingRequests;
            return { hash: 'md5' };
        });

        await requestWalletPinCodeHash();

        expect(during).toBe(1);
        expect(useFireflyWalletStore.getState().pendingRequests).toBe(0);
    });

    test('collapsing the panel the prompt opened cancels the request', async () => {
        mocks.request.mockImplementation(async () => {
            useGlobalState.getState().updateFireflyWalletIsOpen(true);
            await new Promise((resolve) => setTimeout(resolve, 0));
            useGlobalState.getState().updateFireflyWalletIsOpen(false);
            return new Promise(() => {}); // the wallet never answers a prompt nobody can see
        });

        await expect(requestWalletPinCodeHash()).rejects.toBeInstanceOf(PinCodeCancelledError);
        expect(useFireflyWalletStore.getState().pendingRequests).toBe(0);
    });

    test('closes the wallet panel the prompt opened, and leaves one the user had open', async () => {
        mocks.request.mockImplementation(async () => {
            useGlobalState.getState().updateFireflyWalletIsOpen(true);
            return { hash: 'md5' };
        });

        await requestWalletPinCodeHash();
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(false);

        useGlobalState.getState().updateFireflyWalletIsOpen(true);
        await requestWalletPinCodeHash();
        expect(useGlobalState.getState().fireflyWalletIsOpen).toBe(true);
    });
});

describe('withWalletPinCode', () => {
    test('submits without a hash when the user needs no PIN', async () => {
        const submit = vi.fn().mockResolvedValue('ok');

        await expect(withWalletPinCode(submit)).resolves.toBe('ok');

        expect(submit).toHaveBeenCalledTimes(1);
        expect(submit).toHaveBeenCalledWith(undefined);
    });

    test('submits with the hash the wallet answered', async () => {
        mocks.request.mockResolvedValue({ hash: 'md5' });
        const submit = vi.fn().mockResolvedValue('ok');

        await withWalletPinCode(submit);

        expect(submit).toHaveBeenCalledWith('md5');
    });

    test('a 2653 refusal asks again with the requirement forced and submits once more', async () => {
        mocks.request.mockResolvedValueOnce({ hash: null, reason: 'none' }).mockResolvedValueOnce({ hash: 'md5' });
        const submit = vi.fn().mockRejectedValueOnce(PIN_REQUIRED).mockResolvedValueOnce('ok');

        await expect(withWalletPinCode(submit)).resolves.toBe('ok');

        expect(mocks.request).toHaveBeenCalledTimes(2);
        expect(mocks.request.mock.calls[1]?.[1]).toEqual({ forceRequired: true });
        expect(submit).toHaveBeenNthCalledWith(1, undefined);
        expect(submit).toHaveBeenNthCalledWith(2, 'md5');
    });

    test('a 2653 refusal the wallet cannot answer surfaces as is', async () => {
        const submit = vi.fn().mockRejectedValue(PIN_REQUIRED);

        await expect(withWalletPinCode(submit)).rejects.toBe(PIN_REQUIRED);
        expect(submit).toHaveBeenCalledTimes(1);
    });

    test('any other error is not retried', async () => {
        const error = new FireflyApiDataError('wrong pin', 2652, undefined, 401);
        const submit = vi.fn().mockRejectedValue(error);

        await expect(withWalletPinCode(submit)).rejects.toBe(error);
        expect(mocks.request).toHaveBeenCalledTimes(1);
        expect(submit).toHaveBeenCalledTimes(1);
    });

    test('tells the caller before each request to the wallet', async () => {
        mocks.request.mockResolvedValueOnce({ hash: null, reason: 'none' }).mockResolvedValueOnce({ hash: 'md5' });
        const submit = vi.fn().mockRejectedValueOnce(PIN_REQUIRED).mockResolvedValueOnce('ok');
        const onRequest = vi.fn();

        await withWalletPinCode(submit, { onRequest });

        expect(onRequest).toHaveBeenCalledTimes(2);
        expect(onRequest.mock.invocationCallOrder[0]).toBeLessThan(mocks.request.mock.invocationCallOrder[0] ?? 0);
        expect(onRequest.mock.invocationCallOrder[1]).toBeLessThan(mocks.request.mock.invocationCallOrder[1] ?? 0);
    });

    test('a dismissed prompt never submits', async () => {
        mocks.request.mockResolvedValue({ hash: null, reason: 'cancelled' });
        const submit = vi.fn();

        await expect(withWalletPinCode(submit)).rejects.toBeInstanceOf(UserRejectionError);
        expect(submit).not.toHaveBeenCalled();
    });
});
