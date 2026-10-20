'use client';

import { Avatar } from '@dimensiondev/ui/Avatar';
import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { memo } from 'react';

const USERS = [
    { name: 'Vitalik Buterin', handle: 'vitalik.eth', avatar: 'https://cdn.stamp.fyi/avatar/vitalik.eth' },
    { name: 'Stani', handle: 'stani.lens', avatar: 'https://cdn.stamp.fyi/avatar/stani.eth' },
];

export const UserListHoverDemo = memo(function UserListHoverDemo() {
    return (
        <p className="text-sm leading-6">
            Alice, Bob and{' '}
            <EntityHoverCard
                maxWidth={350}
                content={
                    <div className="w-[320px] overflow-hidden rounded-2xl border border-secondaryLine bg-primaryBottom text-main">
                        {USERS.map((user) => (
                            <div key={user.handle} className="flex items-center gap-3 px-4 py-2">
                                <Avatar
                                    src={user.avatar}
                                    size={40}
                                    alt={user.handle}
                                    className="shrink-0 rounded-full border"
                                />
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-bold">{user.name}</span>
                                    <span className="block truncate text-xs text-second">@{user.handle}</span>
                                </span>
                            </div>
                        ))}
                    </div>
                }
            >
                <span className="cursor-pointer font-bold text-highlight">2 others</span>
            </EntityHoverCard>
            .
        </p>
    );
});
