'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { useUpdateEffect } from '@dimensiondev/hooks/useUpdateEffect';
import { CalendarNewsItem } from '@dimensiondev/ui/calendar/CalendarNewsItem';
import type { ParsedEvent } from '@dimensiondev/ui/calendar/calendarTypes';
import { EventSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';
import { ElementAnchor } from '@dimensiondev/ui/ElementAnchor';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useMemo, useRef } from 'react';

import { useNewsList } from '#/components/Calendar/hooks/useEventList.js';
import { Link } from '#/components/Link.js';

interface NewsListProps {
    date: Date;
}

interface Group {
    date: number;
    /** 2024/10/10 */
    label: string;
    events: ParsedEvent[];
}

export function NewsList({ date }: NewsListProps) {
    const listRef = useRef<HTMLDivElement>(null);
    const { data: newsList, isLoading, hasNextPage, isFetching, fetchNextPage } = useNewsList(date);

    const groups = useMemo(() => {
        if (!newsList?.length) return EMPTY_LIST;
        const groups: Group[] = [];
        newsList.forEach((event) => {
            const label = new Date(event.event_date).toLocaleDateString();
            const group: Group = groups.find((g) => g.label === label) || {
                date: event.event_date,
                label,
                events: [],
            };
            if (!group.events.length) groups.push(group);
            group.events.push(event);
        });
        return groups;
    }, [newsList]);

    useUpdateEffect(() => {
        listRef.current?.scrollTo({
            top: 0,
        });
    }, [JSON.stringify(groups)]);

    if (isLoading && !groups.length) {
        return (
            <div className="no-scrollbar relative h-[451px] w-full overflow-y-scroll">
                <div className="flex flex-col gap-8 px-2.5 pt-4">
                    {Array.from({ length: 4 }).map((_, index) => {
                        return <EventSkeleton key={index} />;
                    })}
                </div>
            </div>
        );
    }
    if (!groups.length) {
        return (
            <div className="no-scrollbar relative h-[451px] w-full overflow-y-scroll">
                <NoResultsFallback
                    message={<Trans>No content for the last two weeks.</Trans>}
                    position="absolute"
                    size="sm"
                />
            </div>
        );
    }

    return (
        <div
            className="no-scrollbar relative flex h-[451px] w-full flex-col overflow-y-scroll overscroll-contain"
            ref={listRef}
        >
            {groups.map((group) => {
                return (
                    <div key={group.label}>
                        <p className="sticky top-0 z-1 bg-primaryBottom px-2.5 pb-1 pt-3 text-[13px] font-bold leading-[18px] text-second">
                            {group.label}
                        </p>
                        {group.events.map((event) => (
                            <CalendarNewsItem key={event.event_url} event={event} LinkComponent={Link} />
                        ))}
                    </div>
                );
            })}
            {hasNextPage ? (
                <ElementAnchor className="h-8" callback={() => fetchNextPage()}>
                    {isFetching ? <Loading className="text-main" /> : null}
                </ElementAnchor>
            ) : (
                <p className="py-3 text-center text-xs text-third">
                    <Trans>No more data available.</Trans>
                </p>
            )}
        </div>
    );
}
