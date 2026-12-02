import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { msg } from '@lingui/core/macro';
import { notFound, redirect, RedirectType } from 'next/navigation.js';

import { ChatSettingsRoute } from '#/components/ChatSettingsPage.js';
import { buildChatSettingsPath, parseChatSettingsSection } from '#/helpers/chatSettingsSection.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/chat/settings', {
        title: await createPageTitleSSR(msg`Settings`),
    });
}

// This page awaits its params before rendering, so it is allowed to block
// instead of suspending the whole application.
export const instant = false;

interface PageProps {
    params: Promise<{ section?: string[] }>;
    searchParams: Promise<{ section?: string | string[]; from?: string | string[] }>;
}

function firstSearchParam(value: string | string[] | undefined) {
    return Array.isArray(value) ? value[0] : value;
}

export default async function Page({ params, searchParams }: PageProps) {
    if (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled) notFound();

    const [{ section: segments = [] }, query] = await Promise.all([params, searchParams]);
    const from = firstSearchParam(query.from);

    // Links minted before the section moved into the path: `/chat/settings?section=shared`.
    const legacy = parseChatSettingsSection(firstSearchParam(query.section));
    if (!segments.length && legacy) redirect(buildChatSettingsPath(legacy, from), RedirectType.replace);

    const section = segments.length ? parseChatSettingsSection(segments[0]) : undefined;
    if (segments.length > 1 || (segments.length && !section)) notFound();

    return <ChatSettingsRoute section={section} from={from} />;
}
