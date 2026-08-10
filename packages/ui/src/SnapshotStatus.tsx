import ActiveIcon from '@dimensiondev/assets/snapshot-active.svg';
import ClosedIcon from '@dimensiondev/assets/snapshot-closed.svg';
import RejectedIcon from '@dimensiondev/assets/snapshot-rejected.svg';
import { SnapshotState } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils';
import type { ReactNode } from 'react';

export interface SnapshotStatusProps {
    status: SnapshotState;
    className?: string;
    title: ReactNode;
}

export function SnapshotStatus({ status, className, title }: SnapshotStatusProps) {
    const isActiveOrPending = status === SnapshotState.Active || status === SnapshotState.Pending;

    return (
        <div
            className={classNames(
                'bg-lightMain text-lightBottom flex items-center gap-1 rounded-full px-3 py-[2px] text-sm leading-[18px] opacity-40',
                {
                    '!bg-highlight !text-white !opacity-100': status === SnapshotState.Active,
                    '!bg-highlight !bg-opacity-50 !text-white !opacity-50': status === SnapshotState.Pending,
                    '!bg-danger !bg-opacity-50 !text-white': status === SnapshotState.Rejected,
                },
                className,
            )}
        >
            {isActiveOrPending ? <ActiveIcon /> : status === SnapshotState.Rejected ? <RejectedIcon /> : <ClosedIcon />}
            <span>{title}</span>
        </div>
    );
}
