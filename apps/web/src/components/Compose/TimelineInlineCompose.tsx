'use client';

import { Trans } from '@lingui/react/macro';
import { memo, useCallback } from 'react';

import { InlineCompose } from '#/components/Compose/InlineCompose.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface TimelineInlineComposeProps {
    /** Posts into this club when composing from a club feed. */
    channel?: Channel;
}

/** The composer at the top of the home and club timelines; it scrolls away with the feed. */
export const TimelineInlineCompose = memo(function TimelineInlineCompose({ channel }: TimelineInlineComposeProps) {
    const isLogin = useIsLogin();
    const resolveOpenProps = useCallback(() => ({ type: 'compose' as const, channel }), [channel]);

    return (
        <InlineCompose
            isLogin={isLogin}
            resolveOpenProps={resolveOpenProps}
            placeholder={<Trans>What&apos;s happening...</Trans>}
        />
    );
});
