import { TimeRangeFilter } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';
import { Trans } from '@lingui/react/macro';
import type { JSX } from 'react';

export const resolveTimeRangeShortName = createLookupTableResolver<TimeRangeFilter, string | JSX.Element>(
    {
        [TimeRangeFilter.FiveMinutes]: <Trans>5m</Trans>,
        [TimeRangeFilter.OneHour]: <Trans>1h</Trans>,
        [TimeRangeFilter.SixHours]: <Trans>6h</Trans>,
        [TimeRangeFilter.OneDay]: <Trans>24h</Trans>,
    },
    (timeRange: TimeRangeFilter) => {
        throw new UnreachableError('timeRangeShortName', timeRange);
    },
);

export const resolveTimeRangeSortString = createLookupTableResolver<TimeRangeFilter, string>(
    {
        [TimeRangeFilter.FiveMinutes]: 'm5_trending',
        [TimeRangeFilter.OneHour]: 'h1_trending',
        [TimeRangeFilter.SixHours]: 'h6_trending',
        [TimeRangeFilter.OneDay]: 'h24_trending',
    },
    (timeRange: TimeRangeFilter) => {
        throw new UnreachableError('timeRangeSortString', timeRange);
    },
);
