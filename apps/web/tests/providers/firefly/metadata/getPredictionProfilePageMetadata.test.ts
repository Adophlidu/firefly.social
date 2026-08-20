import { PredictionPlatform } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getPredictionProfilePageMetadata } from '#/providers/firefly/metadata/getPredictionProfilePageMetadata.js';

const {
    cacheLife,
    createPredictionProfileMetadataFromProfile,
    getPredictionProfilePageData,
    getPredictionProfileSocialName,
} = vi.hoisted(() => ({
    cacheLife: vi.fn(),
    createPredictionProfileMetadataFromProfile: vi.fn(),
    getPredictionProfilePageData: vi.fn(),
    getPredictionProfileSocialName: vi.fn(),
}));

vi.mock('next/cache.js', () => ({ cacheLife }));
vi.mock('#/providers/firefly/metadata/createPredictionProfileMetadataFromProfile.js', () => ({
    createPredictionProfileMetadataFromProfile,
}));
vi.mock('#/providers/firefly/metadata/getPredictionProfilePageData.js', () => ({ getPredictionProfilePageData }));
vi.mock('#/providers/firefly/metadata/getPredictionProfileSocialName.js', () => ({ getPredictionProfileSocialName }));

const URL_ADDRESS = '0x3d3fa04191339380bfcdf2a2d95ccca80e171d8d';
const OWNER_EOA = '0x62831debe1d3f8df339f453eeeea838febbb4211';
const PATHNAME = `/polymarket/profile/${URL_ADDRESS}`;

describe('getPredictionProfilePageMetadata', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getPredictionProfilePageData.mockResolvedValue({
            wallet: OWNER_EOA,
            proxy: URL_ADDRESS,
            platform_name: 'junzhang88',
        });
        createPredictionProfileMetadataFromProfile.mockReturnValue({ title: 'stub' });
    });

    it('resolves the social name with the URL address, not the owner EOA', async () => {
        getPredictionProfileSocialName.mockResolvedValue('Jun');

        await getPredictionProfilePageMetadata(URL_ADDRESS, PredictionPlatform.Polymarket, PATHNAME);

        expect(getPredictionProfileSocialName).toHaveBeenCalledTimes(1);
        expect(getPredictionProfileSocialName).toHaveBeenCalledWith(URL_ADDRESS, PredictionPlatform.Polymarket);
        expect(createPredictionProfileMetadataFromProfile).toHaveBeenCalledWith(
            expect.objectContaining({ displayName: 'Jun', pathname: PATHNAME, address: URL_ADDRESS }),
        );
    });

    it('falls back to platform_name when no social identity is attached', async () => {
        getPredictionProfileSocialName.mockResolvedValue(undefined);

        await getPredictionProfilePageMetadata(URL_ADDRESS, PredictionPlatform.Polymarket, PATHNAME);

        expect(createPredictionProfileMetadataFromProfile).toHaveBeenCalledWith(
            expect.objectContaining({ displayName: 'junzhang88' }),
        );
    });
});
