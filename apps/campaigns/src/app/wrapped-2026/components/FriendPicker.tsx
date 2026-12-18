'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { memo, useEffect, useMemo, useRef, useState } from 'react';

import { campaign } from '#/app/wrapped-2026/campaign.js';
import {
    fetchFriendsPage,
    type Friend,
    FRIEND_PLATFORMS,
    type FriendPlatform,
    type FriendsPageParam,
    getLoggedInAccountsKey,
} from '#/app/wrapped-2026/services/friends.js';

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

/** Who the user follows on their currently logged-in platforms, filtered by name or @handle. */
export const FriendPicker = memo(function FriendPicker({ onPick, onPostWithout }: Props) {
    const t = useTranslations();
    const [search, setSearch] = useState('');
    const loggedInKey = getLoggedInAccountsKey();
    const friends = useInfiniteQuery({
        queryKey: [...campaign.accountQueryKey, 'friends', loggedInKey],
        initialPageParam: null as FriendsPageParam | null,
        queryFn: ({ pageParam, signal }) => fetchFriendsPage(pageParam, signal),
        getNextPageParam: (page) => page.next ?? undefined,
        staleTime: 5 * 60 * 1000,
    });
    const { hasNextPage, isFetchingNextPage, fetchNextPage } = friends;

    // Pages interleave platforms, so keep Jira's platform order and drop repeats across pages.
    const loaded = useMemo(() => {
        const seen = new Set<string>();
        return (friends.data?.pages ?? [])
            .flatMap((page) => page.friends)
            .filter((friend) => {
                const key = `${friend.platform}:${friend.id}`;
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            })
            .sort((a, b) => FRIEND_PLATFORMS.indexOf(a.platform) - FRIEND_PLATFORMS.indexOf(b.platform));
    }, [friends.data]);

    // Load the next page when the end of the list scrolls into view.
    const endRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const end = endRef.current;
        if (!end || !hasNextPage) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
            },
            { root: end.parentElement, rootMargin: '120px' },
        );
        observer.observe(end);
        return () => observer.disconnect();
    }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

    const keyword = search.trim().replace(/^@/, '').toLowerCase();
    const matches = loaded.filter(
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

    if (loaded.length === 0) {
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
                    // A search with no match keeps paging through the rest of the list before giving up.
                    <div className="friends-note">
                        {hasNextPage ? t('pass.friendsLoading') : t('pass.friendsEmpty')}
                    </div>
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
                {matches.length > 0 && isFetchingNextPage ? (
                    <div className="friends-note">{t('pass.friendsLoading')}</div>
                ) : null}
                <div ref={endRef} aria-hidden />
            </div>
        </>
    );
});
