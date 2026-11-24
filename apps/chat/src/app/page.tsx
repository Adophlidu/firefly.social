import { ChatPage } from '#/components/ChatPage.js';

interface PageProps {
    searchParams: Promise<{ embedded?: string | string[]; mini?: string | string[]; incognito?: string | string[] }>;
}

export default async function Page({ searchParams }: PageProps) {
    const { embedded, mini, incognito } = await searchParams;
    return <ChatPage embedded={embedded === '1'} mini={mini === '1'} initialIncognito={incognito !== undefined} />;
}
