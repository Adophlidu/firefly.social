import { classNames } from '@dimensiondev/utils/classNames';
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
            className={classNames(
                'flex cursor-pointer flex-col gap-2 border-b border-line p-2 outline-none last:border-none hover:no-underline',
                className,
            )}
            href={event.event_url}
            rel="noopener noreferrer"
            target="_blank"
        >
            <div className="flex w-full justify-between">
                {event.project ? (
                    <div className="flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            className="overflow-hidden rounded-full"
                            src={event.project.logo}
                            width={24}
                            height={24}
                            alt={event.project.name}
                        />
                        <p className="text-main text-xs font-bold">{event.project.name}</p>
                    </div>
                ) : null}
                <p className="bg-bg text-main flex items-center justify-center rounded-md px-2 py-1 text-center text-xs">
                    {event.event_type}
                </p>
            </div>
            <p className="text-main">{event.event_title}</p>
            <p className="text-second text-xs">{event.event_description}</p>
        </LinkComponent>
    );
});
