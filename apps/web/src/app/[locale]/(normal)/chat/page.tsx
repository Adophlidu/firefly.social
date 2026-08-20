import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

import { ChatEmbed } from '#/components/ChatEmbed.js';
import { notFound } from '#/esm/navigation/server.js';

export default function Page() {
    if (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled) notFound();

    return <ChatEmbed />;
}
