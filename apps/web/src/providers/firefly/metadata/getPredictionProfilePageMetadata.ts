import type { PredictionPlatform } from '@dimensiondev/enums';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import type { Metadata } from 'next';

import { PROFILE_PAGE_DATA_DEADLINE_MS, withServerDeadline } from '#/helpers/withDeadline.js';
import { createPredictionProfileMetadataFromProfile } from '#/providers/firefly/metadata/createPredictionProfileMetadataFromProfile.js';
import { getPredictionProfilePageData } from '#/providers/firefly/metadata/getPredictionProfilePageData.js';
import { getPredictionProfileSocialName } from '#/providers/firefly/metadata/getPredictionProfileSocialName.js';

export async function getPredictionProfilePageMetadata(
    address: string,
    platform: PredictionPlatform,
    pathname: string,
): Promise<Metadata> {
    // Both lookups are capped so a slow backend falls back to the formatted address
    // instead of blocking the first byte past the function timeout.
    const [profileResult, socialNameResult] = await Promise.all([
        withServerDeadline(() => getPredictionProfilePageData(address, platform), PROFILE_PAGE_DATA_DEADLINE_MS),
        // Query with the URL address (the Polymarket proxy): the backend keys profileinfo/list
        // responses by the proxy when is_polymarketProxy=true, so querying the resolved EOA
        // would never key-match. Mirrors the page body (useProxyWalletInfo) and the OG image.
        withServerDeadline(() => getPredictionProfileSocialName(address, platform), PROFILE_PAGE_DATA_DEADLINE_MS),
    ]);
    const profile = profileResult.done ? profileResult.value : null;
    const socialName = socialNameResult.done ? socialNameResult.value : undefined;
    const displayName = socialName || profile?.platform_name || formatAddress(address, 4);

    return createPredictionProfileMetadataFromProfile({
        displayName: displayName || `this ${platform} profile`,
        pathname,
        platform,
        address,
    });
}
