'use client';

import { UploadIcon } from '@dimensiondev/icons/UploadIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import {
    artifactGridFooterClassName,
    artifactGridIconClassName,
    artifactGridItemClassName,
    artifactGridPreviewClassName,
    artifactListIconClassName,
    artifactListItemClassName,
    artifactMetaClassName,
    artifactTitleClassName,
    type ArtifactView,
} from '#/components/ArtifactItem.js';

export interface ArtifactUploadJob {
    readonly id: string;
    readonly filename: string;
    /** Byte progress, 0 to 1. Null until the browser reports a total. */
    readonly progress: number | null;
}

/** Painted over the row. Out of flow, so it cannot change the file-sized shell. */
function UploadProgressBar({ percent, className }: { percent: number | null; className: string }) {
    return (
        <div className={cn('absolute h-1.5 overflow-hidden rounded-full bg-line', className)} aria-hidden>
            <div
                className={cn(
                    'h-full rounded-full bg-main',
                    percent === null ? 'w-1/3 animate-pulse motion-reduce:animate-none' : null,
                )}
                style={percent === null ? undefined : { width: `${percent}%` }}
            />
        </div>
    );
}

export const ArtifactUploadItem = memo(function ArtifactUploadItem({
    job,
    view,
}: {
    job: ArtifactUploadJob;
    view: ArtifactView;
}) {
    const { t } = useLingui();
    const percent = job.progress === null ? null : Math.round(job.progress * 100);
    const status = (
        <span
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent ?? undefined}
            aria-label={t`Uploading ${job.filename}`}
            className={artifactMetaClassName}
        >
            {percent === null ? t`Uploading ${job.filename}` : `${percent}%`}
        </span>
    );
    // Same box as the more menu on a finished file, whether or not that button is the tallest part.
    const menuSlot = <span className="size-8 shrink-0" aria-hidden />;

    if (view === 'list') {
        return (
            <li className={cn(artifactListItemClassName, 'relative')}>
                <div className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className={artifactListIconClassName}>
                        <LoadingIcon size="sm" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                        <span className={artifactTitleClassName}>{job.filename}</span>
                        {status}
                    </span>
                </div>
                {menuSlot}
                <UploadProgressBar percent={percent} className="inset-x-3 bottom-1" />
            </li>
        );
    }

    return (
        <li className={artifactGridItemClassName}>
            <div className={artifactGridPreviewClassName}>
                <LoadingIcon size="md" className="text-main" />
                <UploadProgressBar percent={percent} className="inset-x-3 bottom-3" />
            </div>
            <div className={artifactGridFooterClassName}>
                <span className={artifactGridIconClassName}>
                    <UploadIcon className="size-5" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col text-left">
                    <span className={artifactTitleClassName}>{job.filename}</span>
                    {status}
                </span>
                {menuSlot}
            </div>
        </li>
    );
});
