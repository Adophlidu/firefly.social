'use client';

import { CheckSquareIcon } from '@dimensiondev/icons/CheckSquareIcon';
import { ActivityCellAction } from '@dimensiondev/ui/ActivityCellAction';
import { ActivityCellActionTag } from '@dimensiondev/ui/ActivityCellActionTag';
import { Trans } from '@lingui/react/macro';
import type { PropsWithChildren } from 'react';

export function ActivityCellSnapshotAction({ children }: PropsWithChildren) {
    return (
        <ActivityCellAction>
            <ActivityCellActionTag icon={<CheckSquareIcon width={12} height={12} />}>
                <Trans>Voted</Trans>
            </ActivityCellActionTag>
            {children}
        </ActivityCellAction>
    );
}
