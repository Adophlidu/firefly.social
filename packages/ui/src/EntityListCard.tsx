'use client';

import { Avatar } from '@dimensiondev/ui/Avatar';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { CardSurface } from '#/CardSurface.js';
import type { EntityListData, EntityListItem } from '#/entityListData.js';

export type { EntityListData, EntityListItem, EntityListTrend } from '#/entityListData.js';
export { parseEntityListPayload } from '#/entityListData.js';

export interface EntityListCardProps {
    data: EntityListData;
    className?: string;
}

const TREND_COLOR: Record<string, string> = { up: 'text-success', down: 'text-danger', neutral: 'text-second' };

function Initial({ name }: { name: string }) {
    return (
        <span className="bg-main/10 text-main flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
            {[...name][0]?.toUpperCase()}
        </span>
    );
}

const Row = memo(function Row({ item, rank }: { item: EntityListItem; rank?: number }) {
    const content = (
        <>
            {rank !== undefined ? (
                <span className="text-second w-5 shrink-0 text-center text-sm font-semibold tabular-nums">{rank}</span>
            ) : null}
            {item.image ? (
                <Avatar src={item.image} size={32} alt="" className="shrink-0 rounded-full" />
            ) : (
                <Initial name={item.name} />
            )}
            <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-main truncate text-sm font-semibold leading-5">{item.name}</span>
                {item.subtitle ? <span className="text-second truncate text-xs leading-4">{item.subtitle}</span> : null}
            </span>
            {item.value || item.change ? (
                <span className="flex shrink-0 flex-col items-end">
                    {item.value ? (
                        <span className="text-main text-sm font-semibold tabular-nums leading-5">{item.value}</span>
                    ) : null}
                    {item.change ? (
                        <span
                            className={cn(
                                'text-xs tabular-nums leading-4',
                                TREND_COLOR[item.trend ?? 'neutral'] ?? 'text-second',
                            )}
                        >
                            {item.change}
                        </span>
                    ) : null}
                </span>
            ) : null}
        </>
    );
    const className = 'flex min-w-0 items-center gap-3 px-3 py-2.5';

    if (!item.href) return <li className={className}>{content}</li>;
    return (
        <li className="min-w-0">
            <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(className, 'hover:bg-main/5 transition-colors')}
            >
                {content}
            </a>
        </li>
    );
});

export const EntityListCard = memo(function EntityListCard({ data, className }: EntityListCardProps) {
    return (
        <CardSurface fullWidth className={cn('my-4 flex flex-col py-1', className)}>
            {data.title ? (
                <div className="text-main px-3 pb-1 pt-2 text-base font-semibold leading-6">{data.title}</div>
            ) : null}
            <ol className="divide-main/5 m-0 flex list-none flex-col divide-y p-0">
                {data.items.map((item, index) => (
                    <Row key={index} item={item} rank={data.ranked ? index + 1 : undefined} />
                ))}
            </ol>
        </CardSurface>
    );
});
