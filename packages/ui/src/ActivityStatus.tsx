import { ActivityStatus } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils';
import type { ReactNode } from 'react';

export function ActivityStatusTag({ status, label }: { status: ActivityStatus; label: ReactNode }) {
    switch (status) {
        case ActivityStatus.Ended:
            return (
                <div className="bg-primaryBottom/80 text-second rounded-full border border-current px-2.5 text-center text-xs leading-6 font-bold uppercase">
                    {label}
                </div>
            );
        case ActivityStatus.Active:
            return (
                <div className="bg-primaryBottom/80 text-success flex items-center rounded-full border border-current px-2.5 text-center text-xs leading-6 font-bold uppercase">
                    {label}
                    <div className="ml-1 size-2 shrink-0 rounded-full bg-current" />
                </div>
            );
        case ActivityStatus.Upcoming:
            return (
                <div className="bg-primaryBottom/80 text-main rounded-full border border-current px-2.5 text-center text-xs leading-6 font-bold uppercase">
                    {label}
                </div>
            );
        default:
            safeUnreachable(status);
            return null;
    }
}
