import { beforeEach, describe, expect, it, vi } from 'vitest';

import { openPerpsMarketOnWeb, toPerpsMarketPath } from '#/components/Perps/openPerpsMarketOnWeb.js';

const { bridgeRequest } = vi.hoisted(() => ({ bridgeRequest: vi.fn() }));

vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: { NAVIGATE: 'NAVIGATE' },
    iframeBridgeProvider: { request: bridgeRequest },
}));

beforeEach(() => {
    bridgeRequest.mockReset();
});

describe('toPerpsMarketPath', () => {
    it('builds a route for a standard perpetual market', () => {
        expect(toPerpsMarketPath('BTC')).toBe('/perpetuals/BTC?source=firefly%20wallet');
        expect(toPerpsMarketPath('BTC-USDC')).toBe('/perpetuals/BTC?source=firefly%20wallet');
    });

    it('preserves and encodes a HIP-3 dex prefix', () => {
        expect(toPerpsMarketPath('xyz:TSLA')).toBe('/perpetuals/xyz%3ATSLA?source=firefly%20wallet');
    });

    it('adds an open id when reopening the same market', () => {
        expect(toPerpsMarketPath('BTC', 'open-1')).toBe('/perpetuals/BTC?source=firefly%20wallet&openId=open-1');
    });

    it('navigates without closing the wallet', async () => {
        await openPerpsMarketOnWeb('ETH');

        expect(bridgeRequest).toHaveBeenCalledOnce();
        expect(bridgeRequest).toHaveBeenCalledWith('NAVIGATE', {
            path: expect.stringMatching(/^\/perpetuals\/ETH\?source=firefly%20wallet&openId=[0-9a-f-]+$/),
        });
    });
});
