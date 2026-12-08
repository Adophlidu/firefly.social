import type { ProfileCategory, ProfilePageSourceInURL } from '@dimensiondev/enums';
import { SocialProfileCategory, Source } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { notFound, permanentRedirect, RedirectType } from 'next/navigation.js';

import { ProfileCategoryPage } from '#/app/[locale]/(normal)/(detail)/profile/(profile)/[source]/[id]/[category]/ProfileCategoryPage.js';
import { appendSearchParams, type PageSearchParams } from '#/helpers/appendSearchParams.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isProfilePageSource, isSocialSource } from '#/helpers/isSource.js';
import { resolveLegacyFireflyWalletUrl } from '#/helpers/resolveLegacyFireflyWalletUrl.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { getProfileFeedPageData } from '#/providers/firefly/metadata/getProfileFeedPageData.js';
import { getProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';

/** Set by the proxy when it rewrites a bare profile URL to its default category. */
const INTERNAL_PARAM = '_internal';

interface Props {
    params: Promise<{ id: string; category: ProfileCategory; source: ProfilePageSourceInURL }>;
    searchParams: Promise<PageSearchParams>;
}

export default async function Page(props: Props) {
    const params = await props.params;
    const source = resolveSourceFromUrlNoFallback(params.source);
    if (!source || !isProfilePageSource(source)) notFound();

    // A Firefly-hosted wallet now lives on its account's Firefly profile (FW-8439).
    if (source === Source.Wallet) {
        const [{ relatedProfile, identity }, searchParams] = await Promise.all([
            getProfilePageData(source, params.id),
            props.searchParams,
        ]);
        const category = searchParams[INTERNAL_PARAM] ? undefined : params.category;
        const destination = resolveLegacyFireflyWalletUrl(identity.id, category, relatedProfile);
        if (destination) {
            permanentRedirect(appendSearchParams(destination, searchParams, [INTERNAL_PARAM]), RedirectType.replace);
        }
    }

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
