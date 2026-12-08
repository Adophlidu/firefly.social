'use client';

import { ScrollListKey } from '@dimensiondev/enums';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useMemo } from 'react';

import { TakesList } from '#/components/Takes/TakesList.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// with every RSC payload, which drops the state Next kept in the hidden page (#12805).
/** The Takes this Firefly account published through its Firefly Lens account. */
export function FireflyTakes() {
    const { lensAccount: profileLensAccount, isOwner } = useFireflyProfile();
    // The profile response can miss an account the owner already has a session for.
    const ownLensAccount = useFireflyLensProfileStore.use.currentProfile()?.profileId;
    const account = (profileLensAccount ?? (isOwner ? ownLensAccount : null))?.toLowerCase();
    const query = useMemo(() => (account ? ({ kind: 'authors', authors: [account] } as const) : null), [account]);

    const emptyMessage = <Trans>No Takes yet</Trans>;
    // `md` like the sibling profile tabs (Portfolio, Assets, Trades).
    if (!account || !query) return <NoResultsFallback size="md" message={emptyMessage} />;

    return (
        <TakesList
            queryKey={takeQueryKeys.author(account)}
            query={query}
            listKey={`${ScrollListKey.Takes}:author:${account}`}
            emptyMessage={emptyMessage}
            emptySize="md"
        />
    );
}
