import { PredictionPlatform } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getPredictionProfileSocialName } from '#/providers/firefly/metadata/getPredictionProfileSocialName.js';

const { cacheLife, getWalletProfileInfoList } = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    getWalletProfileInfoList: vi.fn(),
}));

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/providers/firefly/prediction/getWalletProfileInfoList.js', () => ({ getWalletProfileInfoList }));

const PROXY = '0x3d3fa04191339380bfcdf2a2d95ccca80e171d8d';
const OWNER_EOA = '0x62831debe1d3f8df339f453eeeea838febbb4211';

// The backend keys profileinfo/list entries by the proxy when is_polymarketProxy=true,
// even when queried with the EOA. This is why the metadata path must query with the
// URL address (the proxy) for the key-match in this module to ever succeed.
function mockProfileInfoKeyedByProxy() {
    getWalletProfileInfoList.mockResolvedValue({
        code: 0,
        data: {
            walletAddress: [
                {
                    [PROXY]: { account: { displayName: 'Jun' } },
                },
            ],
        },
    });
}

describe('getPredictionProfileSocialName', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockProfileInfoKeyedByProxy();
    });

    it('returns the display name when queried with the proxy (URL) address', async () => {
        await expect(getPredictionProfileSocialName(PROXY, PredictionPlatform.Polymarket)).resolves.toBe('Jun');

        expect(getWalletProfileInfoList).toHaveBeenCalledWith(PROXY, PredictionPlatform.Polymarket, true);
    });

    it('returns undefined when queried with the owner EOA — the entry is still keyed by the proxy', async () => {
        await expect(getPredictionProfileSocialName(OWNER_EOA, PredictionPlatform.Polymarket)).resolves.toBeUndefined();
    });
});
