import { DocumentIcon } from '@dimensiondev/icons/DocumentIcon';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { PREVIEW_FILE_ICON, previewFileExtension, previewFileIcon } from '#/previewFileIcon.js';

export interface ChatFileChipProps {
    filename: string;
    className?: string;
}

/** A non-image chat attachment: file-type icon, name and extension. */
export const ChatFileChip = memo(function ChatFileChip({ filename, className }: ChatFileChipProps) {
    const extension = previewFileExtension(filename);
    // previewFileIcon reads a bare name as a sandbox HTML page; an attachment is just a file.
    const Icon = extension ? PREVIEW_FILE_ICON[previewFileIcon(filename)] : DocumentIcon;

    return (
        <div
            className={cn(
                'flex h-16 w-[220px] max-w-full items-center gap-2.5 rounded-2xl bg-black/5 px-3 dark:bg-white/10',
                className,
            )}
            title={filename}
        >
            <span className="bg-main text-primaryBottom flex size-9 shrink-0 items-center justify-center rounded-xl">
                <Icon width={20} height={20} />
            </span>
            <span className="flex min-w-0 flex-col">
                <span className="text-main truncate text-sm font-medium leading-5">{filename}</span>
                {extension ? <span className="text-second text-xs uppercase leading-4">{extension}</span> : null}
            </span>
        </div>
    );
});
