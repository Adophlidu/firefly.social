import { SnapshotState } from '@dimensiondev/enums';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { cn } from '@dimensiondev/utils/cn';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';

export interface SnapshotStatusProps {
    status: SnapshotState;
    className?: string;
}

function StatusTitle({ status }: { status: SnapshotState }) {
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
}

export function SnapshotStatus({ status, className }: SnapshotStatusProps) {
    const isActiveOrPending = status === SnapshotState.Active || status === SnapshotState.Pending;

    return (
        <div
            className={cn(
                'bg-primaryBottom text-secondary flex shrink-0 items-center gap-0.5 rounded-full py-0.5 pl-1.5 pr-2 text-xs font-bold leading-4',
                {
                    'bg-highlight/10 text-highlight': status === SnapshotState.Active,
                    'bg-highlight/10 text-highlight/60': status === SnapshotState.Pending,
                    'bg-success/10 text-success': status === SnapshotState.Passed,
                    'bg-danger/10 text-danger': status === SnapshotState.Rejected,
                },
                className,
            )}
        >
            {isActiveOrPending ? (
                <LightningIcon width={14} height={14} variant="filled" />
            ) : status === SnapshotState.Rejected ? (
                <CloseIcon width={14} height={14} />
            ) : (
                <CheckIcon width={14} height={14} />
            )}
            <span>
                <StatusTitle status={status} />
            </span>
        </div>
    );
}
