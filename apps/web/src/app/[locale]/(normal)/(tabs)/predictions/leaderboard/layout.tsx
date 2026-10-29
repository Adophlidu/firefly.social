'use client';

import type { LayoutProps } from '@dimensiondev/types';
import { Trans } from '@lingui/react/macro';

import { DetailHeader } from '#/components/DetailHeader.js';

export default function BetsLeaderboardLayout(props: LayoutProps<{ locale: string }>) {
    return (
        <div>
            <DetailHeader className="z-30" title={<Trans>Leaderboard</Trans>} bordered={false} />
            <div className="flex grow flex-col">{props.children}</div>
        </div>
    );
}
