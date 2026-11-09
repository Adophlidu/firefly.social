import { ChatPage } from '#/components/ChatPage.js';

interface PageProps {
    searchParams: Promise<{ embedded?: string | string[]; incognito?: string | string[] }>;
}

export default async function Page({ searchParams }: PageProps) {
    const { embedded, incognito } = await searchParams;
    return <ChatPage embedded={embedded === '1'} initialIncognito={incognito !== undefined} />;
}
