import { SourceInURL } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import type { WalletProfile } from '@dimensiondev/types/firefly';
import { getEnsNameFromWalletProfile } from '@dimensiondev/web3/resolvers/getEnsNameFromWalletProfile';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import type { Metadata } from 'next';
import urlcat from 'urlcat';

import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

function resolveCanonicalWalletPathname(pathname: string, addressOrEns: string, canonicalAddress: string) {
    if (addressOrEns === canonicalAddress) return pathname;
    const segments = pathname.split('/');
    // `/profile/:source/:id[/:category]`
    if (segments[1] === 'profile' && segments[3] === addressOrEns) {
        segments[3] = canonicalAddress;
        return segments.join('/');
    }
    return pathname;
}

export function createWalletProfileMetadataFromProfile(
    walletProfile: WalletProfile,
    addressOrEns: string,
    pathname: string,
): Metadata {
    const displayName = getEnsNameFromWalletProfile(walletProfile) || formatAddress(walletProfile.address, 4);
    const title = `View ${displayName} on Firefly`;
    const description = "Track this wallet's swaps, trades and social activity. Follow their journey on Firefly.";
    const canonicalPathname = resolveCanonicalWalletPathname(pathname, addressOrEns, walletProfile.address);
    const images = [
        urlcat(SITE_URL, '/api/og/profile/:source/:address/image', {
            source: SourceInURL.Wallet,
            address: walletProfile.address,
        }),
    ];

    return createSiteMetadata(canonicalPathname, {
        title,
        description,
        openGraph: {
            type: 'profile',
            url: urlcat(SITE_URL, canonicalPathname),
            title,
            description,
            images,
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images,
        },
    });
}
