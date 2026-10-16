'use client';

import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { CodeIcon } from '@dimensiondev/icons/CodeIcon';
import { DocumentIcon } from '@dimensiondev/icons/DocumentIcon';
import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { DownloadIcon } from '@dimensiondev/icons/DownloadIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { MusicIcon } from '@dimensiondev/icons/MusicIcon';
import { TableIcon } from '@dimensiondev/icons/TableIcon';
import { VideoIcon } from '@dimensiondev/icons/VideoIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { LoadingIcon } from '#/LoadingIcon.js';
import { previewFileExtension, type PreviewFileIcon, previewFileIcon } from '#/previewFileIcon.js';
import type { SandboxPreviewKind } from '#/sandboxPreview.js';

export type { SandboxPreviewKind, SandboxPreviewPayload } from '#/sandboxPreview.js';
export {
    isAllowedSandboxPreviewUrl,
    parseSandboxPreviewPayload,
    sandboxPreviewKind,
    sandboxPreviewPageName,
} from '#/sandboxPreview.js';

export type SandboxPreviewCardKind = SandboxPreviewKind;

export interface SandboxPreviewCardProps {
    title: string;
    kind?: SandboxPreviewCardKind;
    expired?: boolean;
    busy?: boolean;
    downloading?: boolean;
    onClick?: () => void;
    onDownload?: () => void;
    className?: string;
}

const FILE_ICON = {
    html: GlobeIcon,
    pdf: DocumentIcon,
    markdown: DocumentTextIcon,
    image: ImageIcon,
    video: VideoIcon,
    audio: MusicIcon,
    code: CodeIcon,
    table: TableIcon,
    archive: ArchiveIcon,
    file: DocumentIcon,
} as const satisfies Record<PreviewFileIcon, typeof DocumentIcon>;

function KindIcon({ title, busy }: { title: string; busy: boolean }) {
    if (busy) {
        return (
            <span className="inline-flex size-5 shrink-0 animate-spin">
                <LoadingIcon size={20} animate={false} />
            </span>
        );
    }
    const Icon = FILE_ICON[previewFileIcon(title)];
    return <Icon width={20} height={20} className="text-second" />;
}

function KindLabel({ kind, title }: { kind: SandboxPreviewCardKind; title: string }): ReactNode {
    if (kind === 'pdf') return <Trans>PDF</Trans>;
    if (kind === 'markdown') return <Trans>Markdown</Trans>;
    if (kind === 'external') {
        const ext = previewFileExtension(title);
        return ext ? ext.toUpperCase() : <Trans>Open in new tab</Trans>;
    }
    return <Trans>Preview</Trans>;
}

/** Compact card above an assistant reply that opens a sandbox HTML preview. */
export const SandboxPreviewCard = memo(function SandboxPreviewCard({
    title,
    kind = 'html',
    expired = false,
    busy = false,
    downloading = false,
    onClick,
    onDownload,
    className,
}: SandboxPreviewCardProps) {
    const { t } = useLingui();
    const viewLabel = kind === 'external' ? t`Open ${title}` : t`View ${title}`;
    const downloadLabel = t`Download`;
    const showDownload = Boolean(onDownload) && !expired;

    return (
        <div
            className={classNames(
                'border-line bg-lightBg relative w-full max-w-xs overflow-hidden rounded-2xl border transition-[border-color] duration-200',
                expired ? 'opacity-70' : 'hover:border-main',
                className,
            )}
        >
            <div className="flex items-center gap-3 px-3 py-2.5">
                <span className="bg-bg flex size-10 shrink-0 items-center justify-center rounded-xl">
                    <KindIcon title={title} busy={busy} />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="text-main block truncate text-sm font-medium">{title}</span>
                    {expired ? (
                        <span className="text-danger block truncate text-xs">
                            <Trans>This preview has expired</Trans>
                        </span>
                    ) : (
                        <span className="text-second block truncate text-xs">
                            <KindLabel kind={kind} title={title} />
                        </span>
                    )}
                </span>
                {showDownload ? (
                    <Tooltip content={<Trans>Download</Trans>} placement="top">
                        <button
                            type="button"
                            disabled={busy || downloading}
                            aria-busy={downloading}
                            aria-label={downloadLabel}
                            className={classNames(
                                'hover:bg-bg focus-visible:ring-main text-second relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2',
                                busy || downloading ? 'cursor-wait' : 'cursor-pointer',
                            )}
                            onClick={onDownload}
                        >
                            {downloading ? <LoadingIcon size={18} /> : <DownloadIcon width={18} height={18} />}
                        </button>
                    </Tooltip>
                ) : null}
            </div>
            {expired ? null : (
                <button
                    type="button"
                    disabled={busy || downloading}
                    aria-busy={busy}
                    aria-label={viewLabel}
                    className={classNames(
                        'focus-visible:ring-main rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset',
                        showDownload ? 'absolute inset-y-0 left-0 right-11' : 'absolute inset-0',
                        busy || downloading ? 'cursor-wait' : 'cursor-pointer',
                    )}
                    onClick={onClick}
                />
            )}
        </div>
    );
});
