import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { LocationIcon } from '@dimensiondev/icons/LocationIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { format } from 'date-fns';
import { type ComponentType, memo } from 'react';

import { CalendarPosterImage } from '#/calendar/CalendarPosterImage.js';
import type { CalendarItemLinkProps, ParsedEvent } from '#/calendar/calendarTypes.js';

export interface CalendarEventItemProps {
    event: ParsedEvent;
    /** Anchor renderer — apps/web passes its Next.js link shim. */
    LinkComponent: ComponentType<CalendarItemLinkProps>;
    /** Forwarded to the poster thumbnail when its image fails to load. */
    posterFallbackSrc?: string;
    className?: string;
}

/**
 * One row in the Calendar card's Events (Luma) tab: host, blurb, location, start
 * time, and a poster thumbnail. Presentational — the app owns the events query
 * and pagination (see apps/web `components/Calendar/EventList.tsx`).
 */
export const CalendarEventItem = memo(function CalendarEventItem({
    event,
    LinkComponent,
    posterFallbackSrc,
    className,
}: CalendarEventItemProps) {
    return (
        <LinkComponent
            className={classNames(
                'text-main border-line flex cursor-pointer flex-col gap-2 border-b p-2 outline-none last:border-none hover:no-underline',
                className,
            )}
            href={event.event_url}
            rel="noopener noreferrer"
            target="_blank"
        >
            {event.host_name && event.host_avatar ? (
                <div className="flex w-full justify-between">
                    <div className="flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={event.host_avatar}
                            className="overflow-hidden rounded-full"
                            width={24}
                            height={24}
                            alt={event.host_name}
                        />
                        <p className="text-xs font-bold leading-4">{event.host_name}</p>
                    </div>
                </div>
            ) : null}
            <p className="text-sm">{event.event_description || event.event_title}</p>
            <p className="text-main flex items-center gap-3 text-[13px] leading-[18px]">
                <LocationIcon width={18} height={18} className="shrink-0" />
                {event.event_full_location}
            </p>
            <p className="text-main flex items-center gap-3 text-[13px] leading-[18px]">
                <CalendarIcon className="shrink-0" width={18} height={18} />
                {format(event.event_date, 'MMM dd, yyyy HH:mm')}
            </p>
            <CalendarPosterImage src={event.poster_url} fallbackSrc={posterFallbackSrc} />
        </LinkComponent>
    );
});
