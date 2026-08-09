'use client';

import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useSuspenseQuery } from '@tanstack/react-query';

import { Image } from '#/components/Image.js';
import { ProjectItem } from '#/components/ProjectItem.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getTopProjects } from '#/providers/firefly/endpoint/getTopProjects.js';

export function ProjectTrendingList() {
    const locale = useLocale();
    const { data, isFetching } = useSuspenseQuery({
        queryKey: ['explore-projects', locale],
        queryFn: async () => {
            return getTopProjects(locale);
        },
    });

    if (!data.length && isFetching) {
        return (
            <NoResultsFallback
                message={
                    <p className="mt-10">
                        <Trans>There is no data available for display.</Trans>
                    </p>
                }
            />
        );
    }

    return (
        <div>
            {data.slice(0, 40).map((x) => {
                return <ProjectItem key={x.project_id} project={x} />;
            })}

            <div className="flex items-center justify-center gap-x-2 p-6 text-base text-secondary">
                <Image width={80} height={24} alt="rootdata" src="/image/rootdata.png" />
                <Trans>Top 40 Projects powered by Rootdata</Trans>
            </div>
        </div>
    );
}
