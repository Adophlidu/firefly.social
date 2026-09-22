import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { notFound } from 'next/navigation.js';

import { ChatEmbed } from '#/components/ChatEmbed.js';

// This page awaits its params before rendering, so it is allowed to block
// instead of suspending the whole application.
export const instant = false;

interface PageProps {
    params: Promise<{ sessionId: string }>;
}

export default async function Page({ params }: PageProps) {
    if (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled) notFound();

    const { sessionId } = await params;
    return <ChatEmbed sessionId={sessionId} />;
}
