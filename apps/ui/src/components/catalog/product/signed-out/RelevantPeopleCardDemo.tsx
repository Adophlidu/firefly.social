'use client';

import {
    RelevantPeopleCard,
    RelevantPeopleCardSkeleton,
    type RelevantPerson,
} from '@dimensiondev/ui/signed-out/RelevantPeopleCard';
import { memo, useState } from 'react';

const person: RelevantPerson = {
    id: 'vitalik',
    displayName: 'Vitalik Buterin',
    handle: 'vitalik.eth',
    avatarUrl: 'https://cdn.stamp.fyi/avatar/vitalik.eth',
    bio: 'Ethereum co-founder. Writing about crypto, public goods and decentralized social.',
};

const longBio =
    'Building decentralised social since 2017. Stewarding open protocols for identity, messaging and payments, shipping clients for Farcaster, Lens, Bluesky and X, and writing long internet notes about all of it — this sentence keeps going so the bio clamps at three lines.';

interface Props {
    variant?: 'default' | 'long-bio' | 'loading';
}

export const RelevantPeopleCardDemo = memo(function RelevantPeopleCardDemo({ variant = 'default' }: Props) {
    const [followed, setFollowed] = useState<string>();

    if (variant === 'loading') {
        return (
            <div className="w-full max-w-sm">
                <RelevantPeopleCardSkeleton />
            </div>
        );
    }

    return (
        <div className="flex w-full max-w-sm flex-col gap-2">
            <RelevantPeopleCard
                people={[variant === 'long-bio' ? { ...person, bio: longBio } : person]}
                onFollow={(p) => setFollowed(p.handle)}
            />
            {followed ? <p className="text-sm text-second">onFollow → @{followed}</p> : null}
        </div>
    );
});
