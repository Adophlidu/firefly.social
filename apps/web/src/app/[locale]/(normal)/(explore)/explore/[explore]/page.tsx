import { ExploreType } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { first } from 'lodash-es';
import { cacheLife } from 'next/cache.js';
import { notFound, redirect, RedirectType } from 'next/navigation.js';
import urlcat from 'urlcat';

import { ProjectTrendingList } from '#/components/ProjectTrendingList.js';
import { TrumpTruthSocialPosts } from '#/components/TrumpTruthSocial/TrumpTruthSocialPosts.js';
import { resolveExploreUrl } from '#/helpers/resolveExploreUrl.js';
import { getEventSlugList } from '#/providers/firefly/prediction/getEventSlugList.js';

interface Props extends LayoutProps<{ explore: ExploreType }> {}

export function generateStaticParams() {
    return Object.values(ExploreType).map((explore) => ({ explore }));
}

async function getCachedEventSlugList() {
    'use cache';
    cacheLife({ revalidate: 60 });
    // Catch inside the cache scope: an error thrown here fails the build-time prerender even if the caller catches it.
    return runInSafeAsync(() => getEventSlugList());
}

export default async function Page(props: Props) {
    const { explore } = await props.params;

    // An unknown type has no default source, so the redirect below would point back at this page.
    if (!Object.values(ExploreType).includes(explore)) notFound();
    if (explore === ExploreType.Projects) return <ProjectTrendingList />;
    if (explore === ExploreType.TruthSocial) return <TrumpTruthSocialPosts />;
    if (explore === ExploreType.Prediction) {
        // Do NOT seed the shared queryClient singleton here: this branch redirects away, so
        // the write never reaches the destination page and only leaks state across requests.
        // A failed slug-list fetch must not fail the prerender (and the build); fall back to trending.
        const slug = first(await getCachedEventSlugList());
        if (slug) redirect(urlcat('/explore/:explore/:source', { explore, source: slug.slug }), RedirectType.replace);
    }
    redirect(resolveExploreUrl(explore), RedirectType.replace);
}
