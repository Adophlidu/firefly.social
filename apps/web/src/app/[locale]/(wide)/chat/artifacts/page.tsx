import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { msg } from '@lingui/core/macro';
import { notFound } from 'next/navigation.js';

import { ChatEmbed } from '#/components/ChatEmbed.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata('/chat/artifacts', {
        title: await createPageTitleSSR(msg`Artifacts`),
    });
}

export default function Page() {
    if (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled) notFound();

    return <ChatEmbed view="artifacts" />;
}
