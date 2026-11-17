'use client';

import { DownloadIcon } from '@dimensiondev/icons/DownloadIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { CardSurface } from '#/CardSurface.js';
import { LoadingIcon } from '#/LoadingIcon.js';
import { Tooltip } from '#/Tooltip.js';

export type ArtifactFileCardBusy = 'open' | 'download' | null;

interface ArtifactFileCardProps {
    title: string;
    /** One line under the title, e.g. `PDF · 1.2 MB · Version 2`. */
    meta: string;
    /** The file-kind glyph shown in the tile. */
    icon: ReactNode;
    /** Which action is in flight; both buttons are disabled while one is. */
    busy?: ArtifactFileCardBusy;
    onOpen: () => void;
    onDownload: () => void;
}

/** A file the agent saved this turn, drawn from its `save_artifact` result. The overlay opens it; the right button downloads. */
export const ArtifactFileCard = memo(function ArtifactFileCard({
    title,
    meta,
    icon,
    busy = null,
    onOpen,
    onDownload,
}: ArtifactFileCardProps) {
    const { t } = useLingui();

    return (
        <CardSurface interactive className="relative max-w-xs">
            <div className="flex items-center gap-3 px-3 py-2.5">
                <span className="bg-bg text-second flex size-10 shrink-0 items-center justify-center rounded-xl">
                    {busy === 'open' ? <LoadingIcon size="md" /> : icon}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="text-main block truncate text-sm font-bold leading-5">{title}</span>
                    <span className="text-second block truncate text-xs">{meta}</span>
                </span>
                <Tooltip content={<Trans>Download</Trans>} placement="top">
                    <button
                        type="button"
                        disabled={busy !== null}
                        aria-busy={busy === 'download'}
                        aria-label={t`Download`}
                        className={cn(
                            'text-second hover:bg-bg focus-visible:ring-main relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2',
                            busy ? 'cursor-wait' : 'cursor-pointer',
                        )}
                        onClick={onDownload}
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
                    'focus-visible:ring-main absolute inset-y-0 left-0 right-11 rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset',
                    busy ? 'cursor-wait' : 'cursor-pointer',
                )}
                onClick={onOpen}
            />
        </CardSurface>
    );
});
