'use client';

import { Trans } from '@lingui/react/macro';

import { NotFound } from '#/components/NotFound.js';

export default function CardNotFound() {
    return <NotFound text={<Trans>No card found.</Trans>} />;
}
