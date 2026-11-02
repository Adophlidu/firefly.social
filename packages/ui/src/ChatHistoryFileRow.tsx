'use client';

import { ChatIcon } from '@dimensiondev/icons/ChatIcon';
import { DownloadIcon } from '@dimensiondev/icons/DownloadIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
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
    // Expired files have nothing to preview, so the row falls back to the chat.
    const open = () => {
        if (expired) onLocate(file);
        else if (busy === null) onPreview(file);
    };

    return (
        <li>
            <div
                role="button"
                tabIndex={0}
                className="hover:bg-lightBg focus-visible:bg-lightBg group flex min-h-14 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 transition-colors focus-visible:outline-none"
                aria-busy={busy === 'preview'}
                onClick={open}
                onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    open();
                }}
            >
                <span
                    className={cn(
                        'bg-lightBg group-hover:bg-line group-focus-visible:bg-line flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors',
                        { 'opacity-50': expired },
                    )}
                >
                    <Icon width={18} height={18} className="text-second" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className={cn('text-main block truncate text-sm', { 'text-third': expired })}>
                        {file.title}
                    </span>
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
                <span className="flex shrink-0 items-center gap-1">
                    {busy === 'preview' ? <LoadingIcon size="sm" className="text-second mx-1.5" /> : null}
                    <IconButton
                        icon={ChatIcon}
                        label={t`Go to chat`}
                        size="sm"
                        iconProps={{ className: 'text-second' }}
                        className="hover:bg-line active:bg-line"
                        onClick={(event) => {
                            event.stopPropagation();
                            onLocate(file);
                        }}
                    />
                    {expired ? null : (
                        <IconButton
                            icon={DownloadIcon}
                            label={t`Download`}
                            size="sm"
                            iconProps={{ className: 'text-second' }}
                            className="hover:bg-line active:bg-line"
                            disabled={busy !== null}
                            loading={busy === 'download'}
                            onClick={(event) => {
                                event.stopPropagation();
                                onDownload(file);
                            }}
                        />
                    )}
                </span>
            </div>
        </li>
    );
});
