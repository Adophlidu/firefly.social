import { ChatPage } from '#/components/ChatPage.js';

interface PageProps {
    searchParams: Promise<{ embedded?: string | string[]; mini?: string | string[] }>;
}

// ChatPage reads the thread id from the pathname (see its doc comment).
export default async function Page({ searchParams }: PageProps) {
    const { embedded, mini } = await searchParams;
    return <ChatPage embedded={embedded === '1'} mini={mini === '1'} />;
}
