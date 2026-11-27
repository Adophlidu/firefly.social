'use client';

import { Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';

import { Image } from '#/components/Image.js';
import { ListInPage } from '#/components/ListInPage.js';
import { ProjectItem } from '#/components/ProjectItem.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getTopProjects } from '#/providers/firefly/endpoint/getTopProjects.js';
import type { Project } from '#/providers/types/Firefly.js';

const fetchNextPage = () => Promise.resolve();

function getProjectItemContent(_index: number, project: Project) {
    return <ProjectItem project={project} />;
}

function ProjectListFooter() {
    return (
        <div className="flex items-center justify-center gap-x-2 p-6 text-base text-secondary">
            <Image width={80} height={24} alt="rootdata" src="/image/rootdata.png" />
            <Trans>Top 40 Projects powered by Rootdata</Trans>
        </div>
    );
}

export function ProjectTrendingList() {
    const locale = useLocale();
    const { data, isFetching } = useQuery({
        queryKey: ['explore-projects', locale],
        queryFn: async () => {
            return getTopProjects(locale);
        },
    });

    if (!data && isFetching) return <Loading />;

    return (
        <ListInPage
            // Not a post feed, so the first load uses the spinner rather than the post skeleton.
            source={Source.Wallet}
            queryResult={{
                data: (data ?? []).slice(0, 40),
                fetchNextPage,
                hasNextPage: false,
                isError: false,
                isFetching,
                isFetchingNextPage: false,
            }}
            NoResultsFallbackProps={{
                message: <Trans>No trending projects</Trans>,
            }}
            VirtualListProps={{
                listKey: `explore-projects:${locale}`,
                computeItemKey: (_index, project) => project.project_id,
                itemContent: getProjectItemContent,
                components: { Footer: ProjectListFooter },
            }}
        />
    );
}
