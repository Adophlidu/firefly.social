import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { msg } from '@lingui/core/macro';
import { notFound } from 'next/navigation.js';

import { ChatRecentsPage } from '#/components/ChatRecentsPage.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/chat/recents', {
        title: await createPageTitleSSR(msg`Recents`),
    });
}

export default function Page() {
    if (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled) notFound();

    return <ChatRecentsPage />;
}
