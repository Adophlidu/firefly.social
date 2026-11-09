'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { ReloadIcon } from '@dimensiondev/icons/ReloadIcon';
import { ChatFileChip } from '@dimensiondev/ui/ChatFileChip';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

export type ComposerAttachmentUpload =
    /** `progress` is 0 to 1, or null until the browser reports a total. */
    | { readonly status: 'uploading'; readonly progress: number | null }
    /** Every byte is sent and the server has not answered yet. */
    | { readonly status: 'processing' }
    | { readonly status: 'failed' };

export interface ComposerImageStripItem {
    readonly id: string;
    readonly previewUrl: string;
    readonly filename: string;
    /** Non-image types render as a file chip instead of a thumbnail. Omit for an image. */
    readonly mediaType?: string;
    /** Omit once the file is ready to send. */
    readonly upload?: ComposerAttachmentUpload;
}

export interface ComposerImageStripProps {
    attachments: readonly ComposerImageStripItem[];
    onRemove: (id: string) => void;
    onRetry?: (id: string) => void;
}

function uploadPercent(upload: ComposerAttachmentUpload | undefined): number | null {
    if (upload?.status !== 'uploading' || upload.progress === null) return null;
    return Math.floor(upload.progress * 100);
}

function UploadProgressBar({
    filename,
    percent,
    trackClassName,
    fillClassName,
}: {
    filename: string;
    percent: number;
    trackClassName: string;
    fillClassName: string;
}) {
    const { t } = useLingui();
    return (
        <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label={t`Uploading ${filename}`}
            className={cn('absolute inset-x-3 bottom-1.5 h-1 overflow-hidden rounded-full', trackClassName)}
        >
            <div
                className={cn('h-full rounded-full transition-[width] motion-reduce:transition-none', fillClassName)}
                style={{ width: `${percent}%` }}
            />
        </div>
    );
}

function FileUploadStatus({ upload }: { upload: ComposerAttachmentUpload }) {
    const percent = uploadPercent(upload);
    return (
        <span className={cn('text-xs leading-4', upload.status === 'failed' ? 'text-fail' : 'text-second')}>
            {upload.status === 'failed' ? (
                <Trans>Upload failed</Trans>
            ) : upload.status === 'processing' ? (
                <Trans>Processing…</Trans>
            ) : percent === null ? (
                <Trans>Uploading…</Trans>
            ) : (
                `${percent}%`
            )}
        </span>
    );
}

function ImageUploadOverlay({
    upload,
    filename,
    onRetry,
}: {
    upload: ComposerAttachmentUpload;
    filename: string;
    onRetry?: () => void;
}) {
    const { t } = useLingui();
    const percent = uploadPercent(upload);
    return (
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/50 text-xs font-medium text-white">
            {upload.status === 'failed' ? (
                onRetry ? (
                    <IconButton
                        icon={ReloadIcon}
                        label={t`Retry`}
                        size="sm"
                        shape="circle"
                        className="text-white hover:bg-white/20"
                        onClick={onRetry}
                    />
                ) : null
            ) : percent === null ? (
                <LoadingIcon size="md" />
            ) : (
                <>
                    {percent}%
                    <UploadProgressBar
                        filename={filename}
                        percent={percent}
                        trackClassName="bg-white/30"
                        fillClassName="bg-white"
                    />
                </>
            )}
        </div>
    );
}

export const ComposerImageStrip = memo(function ComposerImageStrip({
    attachments,
    onRemove,
    onRetry,
}: ComposerImageStripProps) {
    const { t } = useLingui();
    if (attachments.length === 0) return null;

    return (
        <div className="flex flex-wrap gap-2">
            {attachments.map((attachment) => {
                const { upload } = attachment;
                const percent = uploadPercent(upload);
                const handleRetry = onRetry ? () => onRetry(attachment.id) : undefined;
                return (
                    <div key={attachment.id} className="relative">
                        {attachment.mediaType && !attachment.mediaType.startsWith('image/') ? (
                            <>
                                <ChatFileChip
                                    filename={attachment.filename}
                                    status={upload ? <FileUploadStatus upload={upload} /> : undefined}
                                    className={upload?.status === 'failed' && handleRetry ? 'pr-11' : undefined}
                                />
                                {percent === null ? null : (
                                    <UploadProgressBar
                                        filename={attachment.filename}
                                        percent={percent}
                                        trackClassName="bg-line"
                                        fillClassName="bg-main"
                                    />
                                )}
                                {upload?.status === 'failed' && handleRetry ? (
                                    <IconButton
                                        icon={ReloadIcon}
                                        label={t`Retry`}
                                        size="sm"
                                        className="absolute right-2 top-1/2 -translate-y-1/2"
                                        onClick={handleRetry}
                                    />
                                ) : null}
                            </>
                        ) : (
                            <>
                                {/* Blob and data URLs cannot go through next/image. */}
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={attachment.previewUrl}
                                    alt={attachment.filename}
                                    draggable={false}
                                    className="size-16 rounded-2xl object-cover"
                                />
                                {upload ? (
                                    <ImageUploadOverlay
                                        upload={upload}
                                        filename={attachment.filename}
                                        onRetry={handleRetry}
                                    />
                                ) : null}
                            </>
                        )}
                        <Tooltip content={t`Remove attachment`} placement="top">
                            <button
                                type="button"
                                aria-label={t`Remove attachment`}
                                className="bg-main text-primaryBottom absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full"
                                onClick={() => onRemove(attachment.id)}
                            >
                                <CloseIcon width={12} height={12} strokeWidth={2.5} />
                            </button>
                        </Tooltip>
                    </div>
                );
            })}
        </div>
    );
});
