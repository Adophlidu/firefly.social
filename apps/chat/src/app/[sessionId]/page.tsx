import { ChatPage } from '#/components/ChatPage.js';

interface PageProps {
    params: Promise<{ sessionId: string }>;
}

export default async function Page({ params }: PageProps) {
    const { sessionId } = await params;
    return <ChatPage sessionId={sessionId} />;
}
