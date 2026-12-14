import { afterEach, describe, expect, it, vi } from 'vitest';

import { holdHostStandby } from '#/helpers/holdHostStandby.js';

const mocks = vi.hoisted(() => ({ request: vi.fn(async () => undefined), inIframe: true }));

vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: { FIREFLY_WALLET_NOTIFY: 'firefly_wallet_notify' },
    WALLET_BUSY_EVENT: 'WALLET_BUSY',
    iframeBridgeProvider: { request: mocks.request },
}));
vi.mock('@dimensiondev/utils/isRunningInIframe', () => ({ isRunningInIframe: () => mocks.inIframe }));

afterEach(() => {
    mocks.request.mockClear();
    mocks.inIframe = true;
});

describe('holdHostStandby', () => {
    it('tells the host the wallet is busy, then free once released (once)', () => {
        const release = holdHostStandby('pin-code');
        expect(mocks.request).toHaveBeenCalledWith('firefly_wallet_notify', {
            type: 'WALLET_BUSY',
            data: { busy: true, reason: 'pin-code' },
        });

        release();
        release();
        expect(mocks.request).toHaveBeenCalledTimes(2);
        expect(mocks.request).toHaveBeenLastCalledWith('firefly_wallet_notify', {
            type: 'WALLET_BUSY',
            data: { busy: false, reason: 'pin-code' },
        });
    });

    it('does nothing outside the host iframe', () => {
        mocks.inIframe = false;
        holdHostStandby('cards-transfer')();
        expect(mocks.request).not.toHaveBeenCalled();
    });

    it('survives a host that does not know the event', async () => {
        mocks.request.mockRejectedValueOnce(new Error('Method not implemented'));
        expect(() => holdHostStandby('cards-transfer')).not.toThrow();
        await Promise.resolve();
    });
});
