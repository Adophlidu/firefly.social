import { ChatPage } from '#/components/ChatPage.js';

interface PageProps {
    searchParams: Promise<{ embedded?: string | string[] }>;
}

export default async function Page({ searchParams }: PageProps) {
    const { embedded } = await searchParams;
    return <ChatPage embedded={embedded === '1'} />;
}
