import { DocumentIcon } from '@dimensiondev/icons/DocumentIcon';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

import { PREVIEW_FILE_ICON, previewFileExtension, previewFileIcon } from '#/previewFileIcon.js';

export interface ChatFileChipProps {
    filename: string;
    /** Opens a preview; omit when the file has none. */
    onClick?: () => void;
    /** Shown in place of the extension, such as an upload's progress. */
    status?: ReactNode;
    className?: string;
}

/** A non-image chat attachment: file-type icon, name and extension. */
export const ChatFileChip = memo(function ChatFileChip({ filename, onClick, status, className }: ChatFileChipProps) {
    const extension = previewFileExtension(filename);
    // previewFileIcon reads a bare name as a sandbox HTML page; an attachment is just a file.
    const Icon = extension ? PREVIEW_FILE_ICON[previewFileIcon(filename)] : DocumentIcon;

    const Root = onClick ? 'button' : 'div';

    return (
        <Root
            type={onClick ? 'button' : undefined}
            onClick={onClick}
            className={cn(
                'flex h-16 w-[220px] max-w-full items-center gap-2.5 rounded-2xl bg-black/5 px-3 text-left dark:bg-white/10',
                onClick
                    ? 'focus-visible:ring-main cursor-pointer hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 dark:hover:bg-white/15'
                    : undefined,
                className,
            )}
            title={filename}
        >
            <span className="bg-main text-primaryBottom flex size-9 shrink-0 items-center justify-center rounded-xl">
                <Icon width={20} height={20} />
            </span>
            <span className="flex min-w-0 flex-col">
                <span className="text-main truncate text-sm font-medium leading-5">{filename}</span>
                {status ??
                    (extension ? <span className="text-second text-xs uppercase leading-4">{extension}</span> : null)}
            </span>
        </Root>
    );
});
