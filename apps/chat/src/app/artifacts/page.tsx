import { ArtifactsPage } from '#/components/ArtifactsPage.js';
import { ARTIFACT_VIEW_INIT_SCRIPT } from '#/lib/artifactViewPreference.js';

interface PageProps {
    searchParams: Promise<{ embedded?: string | string[] }>;
}

export default async function Page({ searchParams }: PageProps) {
    const { embedded } = await searchParams;
    return (
        <>
            {/* eslint-disable-next-line react/no-danger -- must run during parse, before the skeleton paints */}
            <script dangerouslySetInnerHTML={{ __html: ARTIFACT_VIEW_INIT_SCRIPT }} />
            <ArtifactsPage embedded={embedded === '1'} />
        </>
    );
}
