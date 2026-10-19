import { cn } from '@dimensiondev/utils/cn';
import { type ComponentType, memo } from 'react';

import type { CalendarItemLinkProps, ParsedEvent } from '#/calendar/calendarTypes.js';

export interface CalendarNewsItemProps {
    event: ParsedEvent;
    /** Anchor renderer — apps/web passes its Next.js link shim. */
    LinkComponent: ComponentType<CalendarItemLinkProps>;
    className?: string;
}

/**
 * One row in the Calendar card's News (CoinCarp) tab: project, type pill, title,
 * blurb. Presentational — the app owns the news query, date grouping, and
 * pagination (see apps/web `components/Calendar/NewsList.tsx`).
 */
export const CalendarNewsItem = memo(function CalendarNewsItem({
    event,
    LinkComponent,
    className,
}: CalendarNewsItemProps) {
    return (
        <LinkComponent
            className={cn(
                'hover:bg-bg flex cursor-pointer flex-col gap-1.5 rounded-lg px-2.5 py-3 outline-none transition-colors hover:no-underline',
                className,
            )}
            href={event.event_url}
            rel="noopener noreferrer"
            target="_blank"
        >
            <div className="flex w-full items-center justify-between gap-2">
                {event.project ? (
                    <div className="flex min-w-0 items-center gap-1.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            className="size-5 shrink-0 overflow-hidden rounded-full"
                            src={event.project.logo}
                            width={20}
                            height={20}
                            alt={event.project.name}
                        />
                        <p className="text-main truncate text-[13px] font-bold leading-[18px]">{event.project.name}</p>
                    </div>
                ) : null}
                {event.event_type ? (
                    <p className="bg-bg text-second ml-auto shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium leading-[14px]">
                        {event.event_type}
                    </p>
                ) : null}
            </div>
            <p className="text-main text-medium line-clamp-2 font-bold leading-5">{event.event_title}</p>
            {event.event_description ? (
                <p className="text-second line-clamp-3 text-[13px] leading-[18px]">{event.event_description}</p>
            ) : null}
        </LinkComponent>
    );
});
