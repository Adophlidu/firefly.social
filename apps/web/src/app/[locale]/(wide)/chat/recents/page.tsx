import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { notFound } from 'next/navigation.js';

import { ChatRecentsPage } from '#/components/ChatRecentsPage.js';

export default function Page() {
    if (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled) notFound();

    return <ChatRecentsPage />;
}
