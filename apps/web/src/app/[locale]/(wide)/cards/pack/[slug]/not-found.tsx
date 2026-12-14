'use client';

import { Trans } from '@lingui/react/macro';

import { NotFound } from '#/components/NotFound.js';

export default function CardPackNotFound() {
    return <NotFound text={<Trans>No card pack found.</Trans>} />;
}
