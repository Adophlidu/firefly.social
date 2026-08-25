import { ExploreType } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { first } from 'lodash-es';
import { cacheLife } from 'next/cache.js';
import urlcat from 'urlcat';

import { ProjectTrendingList } from '#/components/ProjectTrendingList.js';
import { TrumpTruthSocialPosts } from '#/components/TrumpTruthSocial/TrumpTruthSocialPosts.js';
import { notFound, redirect, RedirectType } from '#/esm/navigation/server.js';
import { resolveExploreUrl } from '#/helpers/resolveExploreUrl.js';
import { getEventSlugList } from '#/providers/firefly/prediction/getEventSlugList.js';

interface Props extends LayoutProps<{ explore: ExploreType }> {}

export function generateStaticParams() {
    return Object.values(ExploreType).map((explore) => ({ explore }));
}

async function getCachedEventSlugList() {
    'use cache';
    cacheLife({ revalidate: 60 });
    return getEventSlugList();
}

export default async function Page(props: Props) {
    const { explore } = await props.params;

    if (explore === ExploreType.Projects) return <ProjectTrendingList />;
    if (explore === ExploreType.TruthSocial) return <TrumpTruthSocialPosts />;
    if (explore === ExploreType.Prediction) {
        // Do NOT seed the shared queryClient singleton here: this branch redirects away, so
        // the write never reaches the destination page and only leaks state across requests.
        const slugList = await getCachedEventSlugList();
        const slug = first(slugList);
        if (!slug) return notFound();
        redirect(urlcat('/explore/:explore/:source', { explore, source: slug.slug }), RedirectType.replace);
    }
    redirect(resolveExploreUrl(explore), RedirectType.replace);
}
