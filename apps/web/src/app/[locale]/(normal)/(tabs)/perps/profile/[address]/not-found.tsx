'use client';

import { Trans } from '@lingui/react/macro';

import { NotFound } from '#/components/NotFound.js';

export default function PerpsProfileNotFound() {
    return <NotFound text={<Trans>No Hyperliquid trader found.</Trans>} />;
}
