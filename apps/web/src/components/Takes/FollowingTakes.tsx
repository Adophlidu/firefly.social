'use client';

import { AsyncStatus, ScrollListKey, Source } from '@dimensiondev/enums';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useMemo } from 'react';

import { FeedLoadingIndicator } from '#/components/FeedLoadingIndicator.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { TakesList } from '#/components/Takes/TakesList.js';
import { STALE_TIMES } from '#/constants/query.js';
import { followingQueryKeys, resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { getFollowingLensAccounts } from '#/providers/firefly/endpoint/getFollowingLensAccounts.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

const FollowingTakesContent = memo(function FollowingTakesContent({ scope }: { scope: string }) {
    const { data: authors, isError } = useQuery({
        queryKey: followingQueryKeys.takesAuthors(scope),
        queryFn: ({ signal }) => getFollowingLensAccounts(signal),
        staleTime: STALE_TIMES.MINUTE_5,
    });
    const query = useMemo(() => (authors ? ({ kind: 'authors', authors } as const) : null), [authors]);
    const emptyMessage = <Trans>No Takes from people you follow yet</Trans>;

    if (!query) {
        // A failed author lookup reads as an empty feed, same as a failed Takes query.
        if (isError) return <NoResultsFallback message={emptyMessage} />;
        return <FeedLoadingIndicator />;
    }

    return (
        <TakesList
            queryKey={takeQueryKeys.following(scope)}
            query={query}
            listKey={`${ScrollListKey.Takes}:following:${scope}`}
            viewerScoped
            emptyMessage={emptyMessage}
            emptyOnError
        />
    );
});

/**
 * Home "Following" Takes: Takes by the Lens accounts of the wallets the viewer
 * follows on Firefly. Web has no Lens session that follows them (the Firefly
 * Lens account follows nobody), so this is Android's session-less variant.
 */
// Not `memo()`: a server component renders this, and a memo client component there is remounted
// each time the page's RSC payload arrives again, losing the list the user returns to.
export function FollowingTakes() {
    const hydrated = usePersistHydrated(useFireflyProfileStore);
    const status = useFireflyProfileStore.use.status();
    const session = useFireflyProfileStore.use.currentProfileSession();

    if (!hydrated || status !== AsyncStatus.Idle) return <FeedLoadingIndicator />;
    if (!session) return <NotLoginFallback source={Source.Posts} />;

    return <FollowingTakesContent scope={resolveFollowingQueryScope(session.profileId)} />;
}
