'use client';

import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

/** Placeholder until the backend serves the account's LCP takes (FW-8362). */
export const FireflyTakes = memo(function FireflyTakes() {
    return <NoResultsFallback size="md" message={<Trans>Coming soon</Trans>} />;
});
