import { ArtifactsPage } from '#/components/ArtifactsPage.js';

interface PageProps {
    searchParams: Promise<{ embedded?: string | string[] }>;
}

export default async function Page({ searchParams }: PageProps) {
    const { embedded } = await searchParams;
    return <ArtifactsPage embedded={embedded === '1'} />;
}
