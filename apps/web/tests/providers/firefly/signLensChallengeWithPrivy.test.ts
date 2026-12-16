import { afterEach, describe, expect, test, vi } from 'vitest';

const fetchWithSession = vi.hoisted(() => vi.fn());
const iframeRequest = vi.hoisted(() => vi.fn());
const captureException = vi.hoisted(() => vi.fn());

vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetchWithSession } }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://api.test' } }));
vi.mock('#/helpers/ensureCreatedFireflyWallet.js', () => ({
    ensureCreatedFireflyWallet: vi.fn(async () => ({ address: '0x0000000000000000000000000000000000000001' })),
}));
vi.mock('#/store/walletPanelRequestScope.js', () => ({
    withWalletPanelRequestScope: (run: () => unknown) => run(),
}));
vi.mock('@dimensiondev/exception-tracker', () => ({ captureException, ExceptionId: {} }));
vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: { FIREFLY_WALLET_SIGN_MESSAGE: 'sign' },
    iframeBridgeProvider: { request: iframeRequest },
}));

import { FetchError, FireflyUnauthorizedError } from '#/constants/error.js';
import { SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import { signLensChallengeWithPrivy } from '#/providers/firefly/endpoint/signLensChallengeWithPrivy.js';

const LENS_URL = 'https://api.test/v2/lens_account/personal-sign';
const PRIVY_URL = 'https://api.test/v1/privy/eth/personal-sign';

// The backend refuses with HTTP 400 and the code in the body.
function refusal(code: number) {
    return new FetchError('400', LENS_URL, 400, 'Bad Request', JSON.stringify({ code, error: ['refused'] }));
}

afterEach(() => {
    vi.clearAllMocks();
});

describe('signLensChallengeWithPrivy', () => {
    test('signs through the PIN-free Lens endpoint', async () => {
        fetchWithSession.mockResolvedValue({ code: 0, data: { signature: '0xlens', address: '0x1' } });

        await expect(signLensChallengeWithPrivy('challenge')).resolves.toBe('0xlens');
        expect(fetchWithSession).toHaveBeenCalledTimes(1);
        expect(fetchWithSession).toHaveBeenCalledWith(LENS_URL, {
            method: 'POST',
            body: JSON.stringify({ message: 'challenge' }),
        });
        expect(iframeRequest).not.toHaveBeenCalled();
        expect(captureException).not.toHaveBeenCalled();
    });

    test('reports a refusal and falls back to the Privy endpoint', async () => {
        fetchWithSession
            .mockRejectedValueOnce(refusal(2730))
            .mockResolvedValueOnce({ code: 0, data: { signature: '0xprivy', encoding: 'utf-8' } });

        await expect(signLensChallengeWithPrivy('challenge')).resolves.toBe('0xprivy');
        expect(fetchWithSession).toHaveBeenLastCalledWith(PRIVY_URL, {
            method: 'POST',
            body: JSON.stringify({ message: 'challenge', encoding: 'utf-8' }),
        });
        expect(captureException).toHaveBeenCalledTimes(1);
        expect(captureException.mock.calls[0][2]).toMatchObject({ op: 'lensEndpoint', code: 2730 });
        expect(iframeRequest).not.toHaveBeenCalled();
    });

    test('does not report a backend without the endpoint', async () => {
        fetchWithSession
            .mockRejectedValueOnce(new FetchError('404', LENS_URL, 404, 'Not Found', ''))
            .mockResolvedValueOnce({ code: 0, data: { signature: '0xprivy', encoding: 'utf-8' } });

        await expect(signLensChallengeWithPrivy('challenge')).resolves.toBe('0xprivy');
        expect(captureException).not.toHaveBeenCalled();
    });

    test('signs in the Firefly wallet when both endpoints fail', async () => {
        fetchWithSession.mockRejectedValueOnce(refusal(2730)).mockRejectedValueOnce(refusal(1400));
        iframeRequest.mockResolvedValue('0xwallet');

        await expect(signLensChallengeWithPrivy('challenge')).resolves.toBe('0xwallet');
        expect(iframeRequest).toHaveBeenCalledTimes(1);
    });

    test('rethrows the Lens endpoint error when nothing can sign', async () => {
        const lensError = refusal(2730);
        fetchWithSession.mockRejectedValueOnce(lensError).mockRejectedValueOnce(refusal(1400));
        iframeRequest.mockRejectedValue(new Error('user rejected'));

        await expect(signLensChallengeWithPrivy('challenge')).rejects.toBe(lensError);
    });

    test.each([
        ['a superseded session', new SessionTransitionSupersededError()],
        ['an unauthorized session', new FireflyUnauthorizedError()],
    ])('does not fall back on %s', async (_, error) => {
        fetchWithSession.mockRejectedValueOnce(error);

        await expect(signLensChallengeWithPrivy('challenge')).rejects.toBe(error);
        expect(fetchWithSession).toHaveBeenCalledTimes(1);
        expect(iframeRequest).not.toHaveBeenCalled();
        expect(captureException).not.toHaveBeenCalled();
    });
});
