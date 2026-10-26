import { SharePage } from '#/components/SharePage.js';

interface PageProps {
    params: Promise<{ shareId: string }>;
}

export default async function Page({ params }: PageProps) {
    const { shareId } = await params;
    return <SharePage shareId={shareId} />;
}
