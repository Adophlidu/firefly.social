'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { useUpdateEffect } from '@dimensiondev/hooks/useUpdateEffect';
import { EventSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';
import { ElementAnchor } from '@dimensiondev/ui/ElementAnchor';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useMemo, useRef } from 'react';

import { useNewsList } from '#/components/Calendar/hooks/useEventList.js';
import { Image } from '#/components/Image.js';
import { Link } from '#/components/Link.js';
import type { ParsedEvent } from '#/types/calendar.js';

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
            <div className="no-scrollbar relative h-[506px] w-full overflow-y-scroll">
                <div className="flex flex-col gap-10 pt-10">
                    {Array.from({ length: 4 }).map((_, index) => {
                        return <EventSkeleton key={index} />;
                    })}
                </div>
            </div>
        );
    }
    if (!groups.length) {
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
            {groups.map((group) => {
                return (
                    <div className="text-sm" key={group.label}>
                        <p className="p-2 font-bold leading-none">{group.label}</p>
                        {group.events.map((event) => (
                            <Link
                                className="flex cursor-pointer flex-col gap-2 border-b border-line p-2 outline-none last:border-none hover:no-underline"
                                key={event.event_url}
                                href={event.event_url}
                                rel="noopener noreferrer"
                                target="_blank"
                            >
                                <div className="flex w-full justify-between">
                                    {event.project ? (
                                        <div className="flex items-center gap-2">
                                            <Image
                                                className="overflow-hidden rounded-full"
                                                src={event.project.logo}
                                                width={24}
                                                height={24}
                                                alt={event.project.name}
                                            />
                                            <p className="text-xs font-bold text-main">{event.project.name}</p>
                                        </div>
                                    ) : null}
                                    <p className="flex items-center justify-center rounded-md bg-bg px-2 py-1 text-center text-xs text-main">
                                        {event.event_type}
                                    </p>
                                </div>
                                <p className="text-main">{event.event_title}</p>
                                <p className="text-xs text-second">{event.event_description}</p>
                            </Link>
                        ))}
                    </div>
                );
            })}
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
    );
}
