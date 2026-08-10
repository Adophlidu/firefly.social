'use client';

import { ActivityStatus } from '@dimensiondev/enums';
import { ActivityStatusTag as GenericActivityStatusTag } from '@dimensiondev/ui/ActivityStatus';
import { safeUnreachable } from '@dimensiondev/utils';
import { Trans } from '@lingui/react/macro';

export function ActivityStatusTag({ status }: { status: ActivityStatus }) {
    const label = (() => {
        switch (status) {
            case ActivityStatus.Ended:
                return <Trans>Ended</Trans>;
            case ActivityStatus.Active:
                return <Trans>Active</Trans>;
            case ActivityStatus.Upcoming:
                return <Trans>Upcoming</Trans>;
            default:
                safeUnreachable(status);
                return null;
        }
    })();
    return <GenericActivityStatusTag status={status} label={label} />;
}
