import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { notFound } from 'next/navigation.js';

import { ChatSettingsRoute } from '#/components/ChatSettingsPage.js';

// This page awaits its search params before rendering, so it is allowed to block
// instead of suspending the whole application.
export const instant = false;

interface PageProps {
    searchParams: Promise<{ section?: string | string[]; from?: string | string[] }>;
}

export default async function Page({ searchParams }: PageProps) {
    if (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled) notFound();

    const { section, from } = await searchParams;
    return <ChatSettingsRoute section={section} from={from} />;
}
