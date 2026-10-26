import type { ProfilePageSourceInURL } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import type { Metadata } from 'next';
import { notFound, redirect, RedirectType } from 'next/navigation.js';

import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { isProfilePageSource } from '#/helpers/isSource.js';
import { resolveProfilePagePathname } from '#/helpers/resolveProfilePagePathname.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { getProfilePageMetadata } from '#/providers/firefly/metadata/getProfilePageMetadata.js';

type Props = LayoutProps<{ source: ProfilePageSourceInURL; id: string }>;

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { source, id } = await props.params;
    const resolvedSource = resolveSourceFromUrlNoFallback(source);
    if (resolvedSource && isProfilePageSource(resolvedSource)) {
        return getProfilePageMetadata(source, id, resolveProfilePagePathname(source, id));
    }
    return createSiteMetadata(`/profile/${source}/${id}`);
}

export default async function Page(props: Props) {
    const { source, id } = await props.params;
    const resolvedSource = resolveSourceFromUrlNoFallback(source);
    if (!resolvedSource || !isProfilePageSource(resolvedSource)) notFound();
    redirect(getProfileUrl({ source: resolvedSource, profileId: id, handle: id }), RedirectType.replace);
}
