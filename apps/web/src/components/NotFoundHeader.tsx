'use client';

import { DetailPageHeader } from '@dimensiondev/ui/DetailPageHeader';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useComeBack } from '#/hooks/useComeback.js';

/** Mobile header of the 404 page: the shell has no navigation bar there, so this is the way back. */
export const NotFoundHeader = memo(function NotFoundHeader() {
    const comeback = useComeBack();
    return <DetailPageHeader title={<Trans>Page not found</Trans>} onBack={comeback} className="md:hidden" />;
});
