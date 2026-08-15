import { ActivityStatus } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import type { Metadata } from 'next';
import { cacheLife } from 'next/cache.js';

import { ActivityHeader } from '#/components/Activity/ActivityHeader.js';
import { dynamic } from '#/esm/dynamic.js';
import { notFound } from '#/esm/navigation/server.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { createEventMetadataFromActivity } from '#/providers/firefly/metadata/createEventMetadataFromActivity.js';
import { getEventPageData } from '#/providers/firefly/metadata/getEventPageData.js';

const ActivityNavigationBar = dynamic(
    () => import('#/components/Activity/ActivityNavigationBar.js').then((m) => m.ActivityNavigationBar),
    { ssr: false },
);
const ActivityTasks = dynamic(
    () => import('#/components/Activity/ActivityTasks/index.js').then((m) => m.ActivityTasks),
    { ssr: false },
);
const ActivityEndedDialog = dynamic(
    () => import('#/components/Activity/ActivityEndedDialog.js').then((m) => m.ActivityEndedDialog),
    { ssr: false },
);

interface Props extends LayoutProps<{ name: string }> {}

async function getCachedEventPageData(name: string) {
    'use cache';
    cacheLife({ revalidate: 300 });
    return getEventPageData(name);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { name } = await props.params;
    const pathname = `/event/${name}`;
    const data = await getCachedEventPageData(name);

    return data ? createEventMetadataFromActivity(data, name, pathname) : createSiteMetadata(pathname);
}

export default async function Page(props: Props) {
    const { name } = await props.params;
    const data = await getCachedEventPageData(name);
    if (!data) notFound();

    return (
        <div className="flex min-h-svh w-full flex-1 flex-col">
            <ActivityNavigationBar>{data.title}</ActivityNavigationBar>
            <ActivityHeader data={data} />
            <ActivityTasks data={data} name={name} />
            {data.status === ActivityStatus.Ended ? <ActivityEndedDialog data={data} /> : null}
        </div>
    );
}
