'use client';

import { ScrollListKey } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { TakesList } from '#/components/Takes/TakesList.js';
import { takeQueryKeys } from '#/helpers/takeQueryKeys.js';

const QUERY = { kind: 'discover' } as const;

/** Home "For you" Takes: every Take published through the Firefly app, newest first. */
export const DiscoverTakes = memo(function DiscoverTakes() {
    return (
        <TakesList
            queryKey={takeQueryKeys.discover()}
            query={QUERY}
            listKey={`${ScrollListKey.Takes}:discover`}
            emptyMessage={<Trans>No Takes yet</Trans>}
        />
    );
});
