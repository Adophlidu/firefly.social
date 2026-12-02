import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { ActivityStatusTag } from '@dimensiondev/ui/ActivityStatus';
import { cn } from '@dimensiondev/utils/cn';

import { Image } from '#/components/Image.js';
import { ACTIVITY_COVER_FALLBACK } from '#/constants/activity.js';
import { formatEventTimestamp } from '#/helpers/formatTimestamp.js';
import type { ActivityInfoResponse } from '#/providers/types/Firefly.js';

function parseDescription(description: string) {
    return description.split('\\n').map((line, index, array) => (
        <span key={index}>
            {line}
            {index < array.length - 1 && <br />}
        </span>
    ));
}

export function ActivityHeader({
    data,
}: {
    data: Pick<
        Required<ActivityInfoResponse>['data'],
        'title' | 'sub_title' | 'start_time' | 'end_time' | 'status' | 'banner_url' | 'cover_url' | 'description'
    >;
}) {
    return (
        <div className="flex w-full flex-col">
            <Image
                src={data.cover_url || data.banner_url}
                fallback={ACTIVITY_COVER_FALLBACK}
                alt={data.title}
                className={cn('w-full object-cover')}
                width={343}
                height={140}
            />
            <div className="w-full overflow-hidden pb-2 pl-6 pt-4">
                <div className="flex h-6 items-center space-x-1.5 whitespace-nowrap text-small leading-6">
                    <CalendarIcon className="size-4 shrink-0" />
                    <span>
                        {formatEventTimestamp(data.start_time)} - {formatEventTimestamp(data.end_time)} (UTC)
                    </span>
                    <ActivityStatusTag status={data.status} />
                </div>
            </div>
            <div className="w-full px-6 pb-4">
                <div className="w-full space-y-2 border-b border-line pb-4">
                    <h1 className="text-xl font-semibold leading-6">{data.title}</h1>
                    <p className="text-sm leading-6">{parseDescription(data.description)}</p>
                </div>
            </div>
        </div>
    );
}
