'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { GlobeAltIcon } from '@heroicons/react/24/outline';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { LoadingIcon } from '#/LoadingIcon.js';

export interface SandboxPreviewCardProps {
    title: string;
    expired?: boolean;
    busy?: boolean;
    onClick?: () => void;
    className?: string;
}

/** Compact card above an assistant reply that opens a sandbox HTML preview. */
export const SandboxPreviewCard = memo(function SandboxPreviewCard({
    title,
    expired = false,
    busy = false,
    onClick,
    className,
}: SandboxPreviewCardProps) {
    const { t } = useLingui();
    const viewLabel = t`View ${title}`;

    return (
        <div
            className={classNames(
                'border-line bg-lightBg relative w-full max-w-xs overflow-hidden rounded-2xl border',
                expired ? 'opacity-70' : undefined,
                className,
            )}
        >
            <div className="flex items-center gap-3 px-3 py-2.5">
                <span className="bg-bg flex size-10 shrink-0 items-center justify-center rounded-xl">
                    {busy ? (
                        <span className="inline-flex size-5 shrink-0 animate-spin">
                            <LoadingIcon size={20} animate={false} />
                        </span>
                    ) : (
                        <GlobeAltIcon width={20} height={20} className="text-second" />
                    )}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="text-main block truncate text-sm font-medium">{title}</span>
                    {expired ? (
                        <span className="text-danger block truncate text-xs">
                            <Trans>This preview has expired</Trans>
                        </span>
                    ) : (
                        <span className="text-second block truncate text-xs">
                            <Trans>Preview</Trans>
                        </span>
                    )}
                </span>
            </div>
            {expired ? null : (
                <button
                    type="button"
                    disabled={busy}
                    aria-busy={busy}
                    aria-label={viewLabel}
                    className={classNames(
                        'focus-visible:ring-main absolute inset-0 cursor-pointer rounded-[inherit] focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset',
                        busy ? 'cursor-wait' : undefined,
                    )}
                    onClick={onClick}
                />
            )}
        </div>
    );
});
