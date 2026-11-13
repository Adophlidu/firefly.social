import type { LayoutProps } from '@dimensiondev/types';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation.js';
import { Suspense } from 'react';

import { FireflyProfileLayout } from '#/components/FireflyProfile/FireflyProfileLayout.js';
import { ProfileSwitchFallback } from '#/components/Profile/ProfileSwitchFallback.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { isNumericalProfileId } from '#/helpers/isNumericalProfileId.js';
import { getFireflyProfilePageData } from '#/providers/firefly/metadata/getFireflyProfilePageData.js';
import { getFireflyProfilePageMetadata } from '#/providers/firefly/metadata/getFireflyProfilePageMetadata.js';

interface Props extends LayoutProps<{ uid: string }> {}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { uid } = await props.params;
    return getFireflyProfilePageMetadata(uid, getFireflyProfileUrl(uid));
}

export default function Layout(props: Props) {
    return (
        <Suspense fallback={<ProfileSwitchFallback />}>
            <FireflyProfileLayoutContent {...props} />
        </Suspense>
    );
}

async function FireflyProfileLayoutContent(props: Props) {
    const { uid } = await props.params;
    if (!isNumericalProfileId(uid)) notFound();

    const relatedProfile = await getFireflyProfilePageData(uid);
    const account = relatedProfile?.account;
    if (!relatedProfile || !account?.uid) notFound();

    return (
        <FireflyProfileLayout account={account} relatedProfile={relatedProfile}>
            {props.children}
        </FireflyProfileLayout>
    );
}
