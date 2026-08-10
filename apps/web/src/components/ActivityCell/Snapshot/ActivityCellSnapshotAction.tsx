'use client';

import VoteIcon from '@dimensiondev/assets/vote.svg';
import { ActivityCellAction } from '@dimensiondev/ui/ActivityCellAction';
import { ActivityCellActionTag } from '@dimensiondev/ui/ActivityCellActionTag';
import { Trans } from '@lingui/react/macro';
import type { PropsWithChildren } from 'react';

export function ActivityCellSnapshotAction({ children }: PropsWithChildren) {
    return (
        <ActivityCellAction>
            <ActivityCellActionTag icon={<VoteIcon />}>
                <Trans>Voted</Trans>
            </ActivityCellActionTag>
            {children}
        </ActivityCellAction>
    );
}
