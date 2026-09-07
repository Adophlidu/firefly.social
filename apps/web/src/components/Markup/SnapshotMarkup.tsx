'use client';

import { SNAPSHOT_IPFS_GATEWAY_URL } from '@dimensiondev/constants/static';
import { detectEntities, type EntityKind, parseMarkdown } from '@dimensiondev/markup';
import { MarkupRenderer } from '@dimensiondev/ui/MarkupRenderer';
import { defaultMarkupServices, type MarkupServices, MarkupServicesProvider } from '@dimensiondev/ui/markupServices';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, useMemo } from 'react';

import { sanitizeDStorageUrl } from '#/helpers/sanitizeDStorageUrl.js';

// Snapshot proposal bodies are markdown, not post content — mentions / $symbols /
// #hashtags are linkified as plain highlighted text, external URLs as links.
const ENABLED: EntityKind[] = ['mention', 'cashtag', 'hashtag', 'url'];

const SNAPSHOT_SERVICES: MarkupServices = {
    ...defaultMarkupServices,
    resolveImageSrc: (src) => sanitizeDStorageUrl(src, SNAPSHOT_IPFS_GATEWAY_URL),
};

interface SnapshotMarkupProps {
    children?: string | null;
    className?: string;
}

export const SnapshotMarkup = memo<SnapshotMarkupProps>(function SnapshotMarkup({ children, className }) {
    const document = useMemo(
        () => detectEntities(parseMarkdown((children ?? '').trim(), { hardBreaks: true }), { enabled: ENABLED }),
        [children],
    );

    return (
        <MarkupServicesProvider value={SNAPSHOT_SERVICES}>
            <MarkupRenderer document={document} className={classNames('snapshot-markup', className)} />
        </MarkupServicesProvider>
    );
});
