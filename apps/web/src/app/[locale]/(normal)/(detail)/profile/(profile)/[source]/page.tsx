import { SourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { notFound, redirect, RedirectType } from 'next/navigation.js';

import { RedirectProfilePage } from '#/app/[locale]/(normal)/(detail)/profile/pages/RedirectProfilePage.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { isNumericalProfileId as isUID } from '#/helpers/isNumericalProfileId.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { getFireflyProfilePageMetadata } from '#/providers/firefly/metadata/getFireflyProfilePageMetadata.js';

export function generateStaticParams() {
    return [
        SourceInURL.Farcaster,
        SourceInURL.Lens,
        SourceInURL.Twitter,
        SourceInURL.X,
        SourceInURL.Bsky,
        SourceInURL.Wallet,
        SourceInURL.WalletMix,
    ].map((source) => ({ source }));
}

export async function generateMetadata(props: Props) {
    const { source } = await props.params;
    return getFireflyProfilePageMetadata(source, `/profile/${source}`);
}

interface Props extends LayoutProps<{ source: string }> {}

export default async function Page(props: Props) {
    const { source } = await props.params;
    // A Firefly uid opens the Firefly account tab (FW-8362).
    if (isUID(source)) redirect(getFireflyProfileUrl(source), RedirectType.replace);
    const resolvedSource = resolveSourceFromUrlNoFallback(source);
    if (!resolvedSource || !isSocialSource(resolvedSource)) notFound();
    return <RedirectProfilePage source={resolvedSource} />;
}
