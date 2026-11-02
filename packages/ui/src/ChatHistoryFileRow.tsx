'use client';

import { ArrowUpRightIcon } from '@dimensiondev/icons/ArrowUpRightIcon';
import { DownloadIcon } from '@dimensiondev/icons/DownloadIcon';
import { EyeIcon } from '@dimensiondev/icons/EyeIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { IconButton } from '#/IconButton.js';
import { PREVIEW_FILE_ICON, previewFileIcon } from '#/previewFileIcon.js';

/** `offline`: a copy is saved in this browser. `live`: no copy, the sandbox may still serve it. */
export type ChatHistoryFileStatus = 'offline' | 'live' | 'expired';

export interface ChatHistoryFile {
    url: string;
    sessionId: string;
    /** File name shown in the row. */
    title: string;
    sessionTitle: string | null;
    /** ISO time the file first appeared in the thread. */
    createdAt: string;
    status: ChatHistoryFileStatus;
}

export type ChatHistoryFileAction = 'preview' | 'download';

export interface ChatHistoryFileRowProps {
    file: ChatHistoryFile;
    busy?: ChatHistoryFileAction | null;
    onLocate: (file: ChatHistoryFile) => void;
    onPreview: (file: ChatHistoryFile) => void;
    onDownload: (file: ChatHistoryFile) => void;
}

export const ChatHistoryFileRow = memo(function ChatHistoryFileRow({
    file,
    busy = null,
    onLocate,
    onPreview,
    onDownload,
}: ChatHistoryFileRowProps) {
    const { t, i18n } = useLingui();
    const Icon = PREVIEW_FILE_ICON[previewFileIcon(file.title)];
    const expired = file.status === 'expired';

    return (
        <li className="flex min-h-14 items-center gap-3 rounded-xl px-3 py-2">
            <span
                className={cn('bg-lightBg flex size-9 shrink-0 items-center justify-center rounded-lg', {
                    'opacity-50': expired,
                })}
            >
                <Icon width={18} height={18} className="text-second" />
            </span>
            <span className="min-w-0 flex-1">
                <span className={cn('text-main block truncate text-sm', { 'text-third': expired })}>{file.title}</span>
                <span className="text-second block truncate text-xs">
                    {expired ? (
                        <span className="text-danger">
                            <Trans>Expired</Trans>
                        </span>
                    ) : (
                        formatRelativeTime(file.createdAt, { locale: i18n.locale })
                    )}
                    {file.sessionTitle ? ` · ${file.sessionTitle}` : null}
                </span>
            </span>
            <span className="flex shrink-0 items-center">
                <IconButton
                    icon={ArrowUpRightIcon}
                    label={t`Go to chat`}
                    size="sm"
                    shape="circle"
                    iconProps={{ className: 'text-second' }}
                    className="hover:bg-line active:bg-line"
                    onClick={() => onLocate(file)}
                />
                <IconButton
                    icon={EyeIcon}
                    label={t`Preview`}
                    size="sm"
                    shape="circle"
                    iconProps={{ className: 'text-second' }}
                    className="hover:bg-line active:bg-line"
                    disabled={expired || busy !== null}
                    loading={busy === 'preview'}
                    onClick={() => onPreview(file)}
                />
                <IconButton
                    icon={DownloadIcon}
                    label={t`Download`}
                    size="sm"
                    shape="circle"
                    iconProps={{ className: 'text-second' }}
                    className="hover:bg-line active:bg-line"
                    disabled={expired || busy !== null}
                    loading={busy === 'download'}
                    onClick={() => onDownload(file)}
                />
            </span>
        </li>
    );
});
