import type { PredictionPlatform } from '@dimensiondev/enums';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import type { Metadata } from 'next';

import { createPredictionProfileMetadataFromProfile } from '#/providers/firefly/metadata/createPredictionProfileMetadataFromProfile.js';
import { getPredictionProfilePageData } from '#/providers/firefly/metadata/getPredictionProfilePageData.js';
import { getPredictionProfileSocialName } from '#/providers/firefly/metadata/getPredictionProfileSocialName.js';

export async function getPredictionProfilePageMetadata(
    address: string,
    platform: PredictionPlatform,
    pathname: string,
): Promise<Metadata> {
    const profile = await getPredictionProfilePageData(address, platform);
    // Query with the URL address (the Polymarket proxy): the backend keys profileinfo/list
    // responses by the proxy when is_polymarketProxy=true, so querying the resolved EOA
    // would never key-match. Mirrors the page body (useProxyWalletInfo) and the OG image.
    const socialName = await getPredictionProfileSocialName(address, platform);
    const displayName = socialName || profile?.platform_name || formatAddress(address, 4);

    return createPredictionProfileMetadataFromProfile({
        displayName: displayName || `this ${platform} profile`,
        pathname,
        platform,
        address,
    });
}
