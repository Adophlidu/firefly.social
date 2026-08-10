'use client';

import { SnapshotState } from '@dimensiondev/enums';
import { SnapshotStatus as GenericSnapshotStatus } from '@dimensiondev/ui/SnapshotStatus';
import { safeUnreachable } from '@dimensiondev/utils';
import { Trans } from '@lingui/react/macro';
import { useMemo } from 'react';

interface Props {
    status: SnapshotState;
    className?: string;
}

export function SnapshotStatus({ status, className }: Props) {
    const title = useMemo(() => {
        switch (status) {
            case SnapshotState.Active:
                return <Trans>Active</Trans>;
            case SnapshotState.Pending:
                return <Trans>Pending</Trans>;
            case SnapshotState.Passed:
                return <Trans>Passed</Trans>;
            case SnapshotState.Rejected:
                return <Trans>Rejected</Trans>;
            case SnapshotState.Executed:
                return <Trans>Executed</Trans>;
            case SnapshotState.Closed:
                return <Trans>Closed</Trans>;
            default:
                safeUnreachable(status);
                return null;
        }
    }, [status]);
    return <GenericSnapshotStatus status={status} className={className} title={title} />;
}
