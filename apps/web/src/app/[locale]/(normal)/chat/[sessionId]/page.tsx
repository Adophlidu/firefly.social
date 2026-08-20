import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

import { ChatEmbed } from '#/components/ChatEmbed.js';
import { notFound } from '#/esm/navigation/server.js';

interface PageProps {
    params: Promise<{ sessionId: string }>;
}

export default async function Page({ params }: PageProps) {
    if (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled) notFound();

    const { sessionId } = await params;
    return <ChatEmbed sessionId={sessionId} />;
}
