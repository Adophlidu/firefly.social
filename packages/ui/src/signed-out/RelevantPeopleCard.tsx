'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { ActionButton } from '#/ActionButton.js';
import { Avatar } from '#/Avatar.js';
import { Skeleton } from '#/Skeleton.js';

export interface RelevantPerson {
    id: string;
    displayName: string;
    /** Shown after an `@`. */
    handle: string;
    avatarUrl?: string;
    /** Plain text or the app's rich bio markup; clamped to three lines. */
    bio?: ReactNode;
}

function RelevantPeopleFrame({ className, children }: { className?: string; children: ReactNode }) {
    return (
        <section className={cn('border-line flex flex-col gap-3 rounded-2xl border p-4', className)}>
            <h2 className="text-main text-xl font-bold">
                <Trans>Relevant people</Trans>
            </h2>
            {children}
        </section>
    );
}

export interface RelevantPeopleCardProps {
    people: RelevantPerson[];
    onFollow: (person: RelevantPerson) => void;
    className?: string;
}

/** X-style "Relevant people" card: avatar, name, handle, clamped bio and a Follow button per person. */
export const RelevantPeopleCard = memo(function RelevantPeopleCard({
    people,
    onFollow,
    className,
}: RelevantPeopleCardProps) {
    if (!people.length) return null;

    return (
        <RelevantPeopleFrame className={className}>
            {people.map((person) => (
                <div key={person.id} className="flex gap-3">
                    <Avatar className="shrink-0" src={person.avatarUrl} size={48} alt={person.displayName} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <div className="flex min-w-0 flex-1 flex-col">
                                <span className="text-medium text-main truncate font-bold">{person.displayName}</span>
                                <span className="text-medium text-second truncate">@{person.handle}</span>
                            </div>
                            <ActionButton className="shrink-0 px-4" size="sm" onClick={() => onFollow(person)}>
                                <Trans>Follow</Trans>
                            </ActionButton>
                        </div>
                        {person.bio ? (
                            <div className="break-word text-medium text-main line-clamp-3">{person.bio}</div>
                        ) : null}
                    </div>
                </div>
            ))}
        </RelevantPeopleFrame>
    );
});

export const RelevantPeopleCardSkeleton = memo(function RelevantPeopleCardSkeleton({
    className,
}: {
    className?: string;
}) {
    return (
        <RelevantPeopleFrame className={className}>
            <div className="flex h-[116px] gap-3">
                <Skeleton className="size-12 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-4 w-2/5" />
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="mt-1 h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                </div>
            </div>
        </RelevantPeopleFrame>
    );
});
