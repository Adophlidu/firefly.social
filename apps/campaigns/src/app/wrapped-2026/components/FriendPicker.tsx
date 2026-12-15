'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { memo, useState } from 'react';

import { fetchFriends, type Friend, type FriendPlatform } from '#/app/wrapped-2026/services/friends.js';

const PLATFORM_LABELS: Record<FriendPlatform, string> = {
    twitter: 'X',
    lens: 'Lens',
    farcaster: 'Farcaster',
    bsky: 'Bluesky',
};

interface Props {
    onPick: (friend: Friend) => void;
    /** Shown when there is no one to @ (follows no one, or the lists failed to load). */
    onPostWithout: () => void;
}

/** Who the user follows on their bound platforms, filtered by name or @handle. */
export const FriendPicker = memo(function FriendPicker({ onPick, onPostWithout }: Props) {
    const t = useTranslations();
    const [search, setSearch] = useState('');
    const friends = useQuery({
        queryKey: ['wrapped-2026', 'friends'],
        queryFn: ({ signal }) => fetchFriends(signal),
        staleTime: 5 * 60 * 1000,
    });

    const keyword = search.trim().replace(/^@/, '').toLowerCase();
    const matches = (friends.data ?? []).filter(
        (friend) =>
            !keyword || friend.handle.toLowerCase().includes(keyword) || friend.name.toLowerCase().includes(keyword),
    );

    const postWithout = (
        <button className="btn btn-white" type="button" onClick={onPostWithout}>
            {t('pass.friendsPostWithout')}
        </button>
    );

    if (friends.isPending) return <div className="friends-note">{t('pass.friendsLoading')}</div>;

    if (friends.isError) {
        return (
            <>
                <div className="friends-note">{t('pass.friendsFailed')}</div>
                <div className="share-row">
                    <button className="btn btn-yellow" type="button" onClick={() => void friends.refetch()}>
                        {t('pass.friendsRetry')}
                    </button>
                    {postWithout}
                </div>
            </>
        );
    }

    if (friends.data.length === 0) {
        return (
            <>
                <div className="friends-note">{t('pass.friendsNone')}</div>
                <div className="share-row">{postWithout}</div>
            </>
        );
    }

    return (
        <>
            <input
                className="friend-search"
                type="search"
                value={search}
                placeholder={t('pass.friendsSearch')}
                aria-label={t('pass.friendsSearch')}
                onChange={(event) => setSearch(event.target.value)}
            />
            <div className="friends">
                {matches.length === 0 ? (
                    <div className="friends-note">{t('pass.friendsEmpty')}</div>
                ) : (
                    matches.map((friend) => (
                        <button
                            key={`${friend.platform}:${friend.id}`}
                            className="friend"
                            type="button"
                            onClick={() => onPick(friend)}
                        >
                            <span className="avatar" aria-hidden>
                                {friend.avatar ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={friend.avatar} alt="" loading="lazy" />
                                ) : (
                                    friend.handle.charAt(0).toUpperCase()
                                )}
                            </span>
                            <span className="friend-name">
                                {friend.name}
                                <small>@{friend.handle}</small>
                            </span>
                            <span className="friend-platform">{PLATFORM_LABELS[friend.platform]}</span>
                        </button>
                    ))
                )}
            </div>
        </>
    );
});
