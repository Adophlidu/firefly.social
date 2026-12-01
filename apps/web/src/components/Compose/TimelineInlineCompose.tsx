'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { InlineCompose } from '#/components/Compose/InlineCompose.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';

const OPEN_PROPS = { type: 'compose' as const };

/** The composer at the top of the home timeline; it scrolls away with the feed. */
export const TimelineInlineCompose = memo(function TimelineInlineCompose() {
    const isLogin = useIsLogin();

    return (
        <InlineCompose
            isLogin={isLogin}
            openProps={OPEN_PROPS}
            placeholder={<Trans>What&apos;s happening...</Trans>}
            className="border-t"
        />
    );
});
