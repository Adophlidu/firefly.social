'use client';

import { DownloadIcon } from '@dimensiondev/icons/DownloadIcon';
import { CardSurface } from '@dimensiondev/ui/CardSurface';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { formatFileSize } from '@dimensiondev/utils/formatFileSize';
import { Trans, useLingui } from '@lingui/react/macro';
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
    const [busy, setBusy] = useState<'open' | 'download' | null>(null);
    const title = artifact.title;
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
        <CardSurface interactive className="relative max-w-xs">
            <div className="flex items-center gap-3 px-3 py-2.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-bg text-second">
                    {busy === 'open' ? (
                        <LoadingIcon size="md" />
                    ) : (
                        <ArtifactKindIcon kind={artifact.kind} className="size-5" />
                    )}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-main">{title}</span>
                    <span className="block truncate text-xs text-second">{meta.join(' · ')}</span>
                </span>
                <Tooltip content={<Trans>Download</Trans>} placement="top">
                    <button
                        type="button"
                        disabled={busy !== null}
                        aria-busy={busy === 'download'}
                        aria-label={t`Download`}
                        className={cn(
                            'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg text-second hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-main',
                            busy ? 'cursor-wait' : 'cursor-pointer',
                        )}
                        onClick={() => run('download')}
                    >
                        {busy === 'download' ? <LoadingIcon size="md" /> : <DownloadIcon width={18} height={18} />}
                    </button>
                </Tooltip>
            </div>
            <button
                type="button"
                disabled={busy !== null}
                aria-busy={busy === 'open'}
                aria-label={t`Open ${title}`}
                className={cn(
                    'absolute inset-y-0 left-0 right-11 rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-main',
                    busy ? 'cursor-wait' : 'cursor-pointer',
                )}
                onClick={() => run('open')}
            />
        </CardSurface>
    );
});
