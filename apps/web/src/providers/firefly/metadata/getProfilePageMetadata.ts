import type { ProfilePageSourceInURL } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { Metadata } from 'next';

import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { isProfilePageSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { getSocialProfilePageMetadata } from '#/providers/firefly/metadata/getSocialProfilePageMetadata.js';
import { getWalletProfilePageMetadata } from '#/providers/firefly/metadata/getWalletProfilePageMetadata.js';

export async function getProfilePageMetadata(source: string, id: string, pathname: string): Promise<Metadata> {
    const resolvedSource = resolveSourceFromUrlNoFallback(source);
    if (!resolvedSource || !isProfilePageSource(resolvedSource)) {
        return createSiteMetadata(pathname);
    }

    if (resolvedSource === Source.Wallet || resolvedSource === Source.WalletMix) {
        return getWalletProfilePageMetadata(id, pathname, resolvedSource);
    }

    return getSocialProfilePageMetadata(source as ProfilePageSourceInURL, id, pathname);
}
