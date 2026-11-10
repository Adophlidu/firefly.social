'use client';

import { Trans } from '@lingui/react/macro';

/** Message for the NoResultsFallback of a protected X profile. */
export function ProtectedPostsMessage() {
    return <Trans>These posts are protected</Trans>;
}

/** Description for the NoResultsFallback of a protected X profile. */
export function ProtectedPostsDescription() {
    return (
        <Trans>
            Only approved followers can see these posts.
            <br />
            To request access, click Follow.
        </Trans>
    );
}
