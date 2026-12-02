import { CalendarIcon } from '@dimensiondev/icons/CalendarIcon';
import { LocationIcon } from '@dimensiondev/icons/LocationIcon';
import { cn } from '@dimensiondev/utils/cn';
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
            className={cn(
                'text-main hover:bg-bg focus-visible:ring-highlight flex cursor-pointer flex-col gap-2 rounded-lg px-2.5 py-3 outline-none transition-colors hover:no-underline focus-visible:ring-2',
                className,
            )}
            href={event.event_url}
            rel="noopener noreferrer"
            target="_blank"
        >
            {event.host_name && event.host_avatar ? (
                <div className="flex min-w-0 items-center gap-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={event.host_avatar}
                        className="size-5 shrink-0 overflow-hidden rounded-full"
                        width={20}
                        height={20}
                        alt={event.host_name}
                    />
                    <p className="text-small truncate font-bold leading-[18px]">{event.host_name}</p>
                </div>
            ) : null}
            <p className="text-medium line-clamp-3 font-bold leading-5">
                {event.event_description || event.event_title}
            </p>
            <div className="text-second text-small flex flex-col gap-1 leading-[18px]">
                <p className="flex items-center gap-1.5">
                    <CalendarIcon className="shrink-0" width={16} height={16} />
                    {format(event.event_date, 'MMM dd, yyyy HH:mm')}
                </p>
                {event.event_full_location ? (
                    <p className="flex items-center gap-1.5">
                        <LocationIcon className="shrink-0" width={16} height={16} />
                        <span className="truncate">{event.event_full_location}</span>
                    </p>
                ) : null}
            </div>
            <CalendarPosterImage className="mt-1" src={event.poster_url} fallbackSrc={posterFallbackSrc} />
        </LinkComponent>
    );
});
