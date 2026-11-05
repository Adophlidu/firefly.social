'use client';

import { UploadIcon } from '@dimensiondev/icons/UploadIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

export interface ArtifactUploadJob {
    readonly id: string;
    readonly filename: string;
    /** Byte progress, 0 to 1. Null until the browser reports a total. */
    readonly progress: number | null;
}

export const ArtifactUploadList = memo(function ArtifactUploadList({ jobs }: { jobs: readonly ArtifactUploadJob[] }) {
    const { t } = useLingui();
    if (!jobs.length) return null;

    return (
        <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto" aria-label={t`Uploads`}>
            {jobs.map((job) => {
                const percent = job.progress === null ? null : Math.round(job.progress * 100);
                return (
                    <li key={job.id} className="flex flex-col gap-2 rounded-xl border border-line px-3 py-2.5">
                        <div className="flex items-center gap-3">
                            <UploadIcon className="size-4 shrink-0 text-second" />
                            <span className="min-w-0 flex-1 truncate text-medium font-bold text-main">
                                {job.filename}
                            </span>
                            <span className="flex w-10 shrink-0 justify-end text-xs tabular-nums text-second">
                                {percent === null ? <LoadingIcon size="sm" /> : `${percent}%`}
                            </span>
                        </div>
                        <div
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={percent ?? undefined}
                            aria-label={t`Uploading ${job.filename}`}
                            className="h-1.5 overflow-hidden rounded-full bg-line"
                        >
                            <div
                                className={cn(
                                    'h-full rounded-full bg-main',
                                    percent === null ? 'w-1/3 animate-pulse motion-reduce:animate-none' : null,
                                )}
                                style={percent === null ? undefined : { width: `${percent}%` }}
                            />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
});
