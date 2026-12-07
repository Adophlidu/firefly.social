'use client';

import { Trans } from '@lingui/react/macro';

import { InlineCompose } from '#/components/Compose/InlineCompose.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';

const OPEN_PROPS = { type: 'compose' as const };

/** The composer at the top of the home timeline; it scrolls away with the feed. */
// Not `memo()`: a server component renders this, and a memo client component there is remounted
// each time the page's RSC payload arrives again, losing the list the user returns to.
export function TimelineInlineCompose() {
    const isLogin = useIsLogin();

    return (
        <InlineCompose
            isLogin={isLogin}
            openProps={OPEN_PROPS}
            placeholder={<Trans>What&apos;s happening...</Trans>}
            className="border-t"
        />
    );
}
