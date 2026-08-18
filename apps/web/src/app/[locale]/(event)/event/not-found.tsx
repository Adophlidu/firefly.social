'use client';

import { Trans } from '@lingui/react/macro';

import { NotFound } from '#/components/NotFound.js';

export default function EventNotFound() {
    return <NotFound text={<Trans>Event could not be found.</Trans>} />;
}
