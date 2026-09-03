'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { useUpdateEffect } from '@dimensiondev/hooks/useUpdateEffect';
import { CalendarEventItem } from '@dimensiondev/ui/calendar/CalendarEventItem';
import { EventSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';
import { ElementAnchor } from '@dimensiondev/ui/ElementAnchor';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useRef } from 'react';

import { useLumaEvents } from '#/components/Calendar/hooks/useLumaEvents.js';
import { Link } from '#/components/Link.js';

interface EventListProps {
    date: Date;
}

export function EventList({ date }: EventListProps) {
    const listRef = useRef<HTMLDivElement>(null);
    const { isLoading, isFetching, data = EMPTY_LIST, hasNextPage, fetchNextPage } = useLumaEvents(date);

    useUpdateEffect(() => {
        listRef.current?.scrollTo({
            top: 0,
        });
    }, [JSON.stringify(data)]);

    if (isLoading) {
        return (
            <div className="no-scrollbar relative h-[506px] w-full overflow-y-scroll">
                <div className="flex flex-col gap-10 pt-10">
                    {Array.from({ length: 4 }).map((_, index) => {
                        return <EventSkeleton key={index} />;
                    })}
                </div>
            </div>
        );
    }

    if (!data.length) {
        return (
            <div className="no-scrollbar relative h-[506px] w-full overflow-y-scroll">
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
            className="no-scrollbar relative flex h-[506px] w-full flex-col gap-2.5 overflow-y-scroll overscroll-contain"
            ref={listRef}
        >
            <div className="pt-3">
                {data.map((event) => (
                    <CalendarEventItem key={event.event_id} event={event} LinkComponent={Link} />
                ))}
                {hasNextPage ? (
                    <ElementAnchor className="h-8" callback={() => fetchNextPage()}>
                        {isFetching ? <Loading className="text-main" /> : null}
                    </ElementAnchor>
                ) : (
                    <p className="py-2 text-center text-xs text-second">
                        <Trans>No more data available.</Trans>
                    </p>
                )}
            </div>
        </div>
    );
}
