import type { ProfileCategory, ProfilePageSourceInURL } from '@dimensiondev/enums';
import { SocialProfileCategory, Source } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { notFound } from 'next/navigation.js';

import { ProfileCategoryPage } from '#/app/[locale]/(normal)/(detail)/profile/(profile)/[source]/[id]/[category]/ProfileCategoryPage.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isProfilePageSource, isSocialSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { getProfileFeedPageData } from '#/providers/firefly/metadata/getProfileFeedPageData.js';

interface Props extends LayoutProps<{ id: string; category: ProfileCategory; source: ProfilePageSourceInURL }> {}

export default async function Page(props: Props) {
    const params = await props.params;
    const source = resolveSourceFromUrlNoFallback(params.source);
    if (!source || !isProfilePageSource(source)) notFound();

    const shouldLoadPublicFeed =
        params.category === SocialProfileCategory.Feed &&
        isSocialSource(source) &&
        source !== Source.Twitter &&
        !isRequestedLoginSource(source);
    const initialFeedPage = shouldLoadPublicFeed
        ? await runInSafeAsync(() => getProfileFeedPageData(source, params.id))
        : undefined;

    return <ProfileCategoryPage params={params} initialFeedPage={initialFeedPage} />;
}
