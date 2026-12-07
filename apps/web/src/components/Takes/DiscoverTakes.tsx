'use client';

import { ScrollListKey } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';

import { TakesList } from '#/components/Takes/TakesList.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';

const QUERY = { kind: 'discover' } as const;

/** Home "For you" Takes: every Take published through the Firefly app, newest first. */
// Not `memo()`: a server component renders this, and a memo client component there is remounted
// each time the page's RSC payload arrives again, losing the list the user returns to.
export function DiscoverTakes() {
    return (
        <TakesList
            queryKey={takeQueryKeys.discover()}
            query={QUERY}
            listKey={`${ScrollListKey.Takes}:discover`}
            emptyMessage={<Trans>No Takes yet</Trans>}
        />
    );
}
