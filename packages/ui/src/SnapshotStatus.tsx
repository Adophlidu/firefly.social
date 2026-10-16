import { SnapshotState } from '@dimensiondev/enums';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { classNames } from '@dimensiondev/utils/classNames';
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
            className={classNames(
                'bg-lightMain text-lightBottom flex items-center gap-1 rounded-full px-3 py-[2px] text-sm leading-[18px] opacity-40',
                {
                    '!bg-highlight !text-white !opacity-100': status === SnapshotState.Active,
                    '!bg-highlight !bg-opacity-50 !text-white !opacity-50': status === SnapshotState.Pending,
                    '!bg-success !text-white !opacity-100': status === SnapshotState.Passed,
                    '!bg-danger !text-white !opacity-100': status === SnapshotState.Rejected,
                },
                className,
            )}
        >
            {isActiveOrPending ? (
                <LightningIcon width={20} height={20} variant="filled" />
            ) : status === SnapshotState.Rejected ? (
                <CloseIcon width={20} height={20} />
            ) : (
                <CheckIcon width={20} height={20} />
            )}
            <span>
                <StatusTitle status={status} />
            </span>
        </div>
    );
}
