'use client';

import { ArtifactFileCard, type ArtifactFileCardBusy } from '@dimensiondev/ui/ArtifactFileCard';
import { formatFileSize } from '@dimensiondev/utils/formatFileSize';
import { useLingui } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { ArtifactKindIcon } from '#/components/ArtifactItem.js';
import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { artifactKindLabel } from '#/lib/artifactKindLabel.js';
import { downloadArtifact, presentArtifact } from '#/lib/artifacts.js';
import { isEmbedded, requestHostOpenFilePreview } from '#/lib/iframeBridge.js';
import type { SavedArtifact } from '#/lib/savedArtifacts.js';

/** A file the agent saved to the library this turn; opens the version that call saved. */
export const SavedArtifactCard = memo(function SavedArtifactCard({ artifact }: { artifact: SavedArtifact }) {
    const { t } = useLingui();
    const enqueueSnackbar = useEnqueueSnackbar();
    const [busy, setBusy] = useState<ArtifactFileCardBusy>(null);
    const version = artifact.latestVersion;
    const meta = [artifactKindLabel(artifact.kind), formatFileSize(artifact.sizeBytes)];
    if (version > 1) meta.push(t`Version ${version}`);

    const run = (action: 'open' | 'download') => {
        if (busy) return;
        setBusy(action);
        const pending =
            action === 'open'
                ? presentArtifact(artifact, { embedded: isEmbedded(), preview: requestHostOpenFilePreview })
                : downloadArtifact(artifact);
        void pending
            .catch(() => enqueueSnackbar(t`Could not open that file. Try again.`, { variant: 'error' }))
            .finally(() => setBusy(null));
    };

    return (
        <ArtifactFileCard
            title={artifact.title}
            meta={meta.join(' · ')}
            icon={<ArtifactKindIcon kind={artifact.kind} className="size-5" />}
            busy={busy}
            onOpen={() => run('open')}
            onDownload={() => run('download')}
        />
    );
});
