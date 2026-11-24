'use client';

import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo, useRef } from 'react';

export interface ChatAttachButtonProps {
    onAddFiles: (files: readonly File[]) => void | Promise<void>;
    /** `accept` of the file picker. Omit to allow any file type. */
    fileAccept?: string;
    /** Filters picked files. Omit to accept every file. */
    acceptFile?: (file: File) => boolean;
    disabled?: boolean;
    iconSize?: number;
    className?: string;
}

/** The chat composer's "+" button with its hidden file picker. */
export const ChatAttachButton = memo(function ChatAttachButton({
    onAddFiles,
    fileAccept,
    acceptFile,
    disabled = false,
    iconSize = 20,
    className,
}: ChatAttachButtonProps) {
    const { t } = useLingui();
    const fileInputRef = useRef<HTMLInputElement>(null);

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                accept={fileAccept}
                multiple
                className="hidden"
                aria-label={t`Attach files`}
                onChange={(event) => {
                    const picked = Array.from(event.target.files ?? []);
                    event.target.value = '';
                    const files = acceptFile ? picked.filter(acceptFile) : picked;
                    if (files.length > 0) void onAddFiles(files);
                }}
            />
            <Tooltip content={t`Attach`} placement="top">
                <button
                    type="button"
                    aria-label={t`Attach`}
                    disabled={disabled}
                    className={cn(
                        'flex shrink-0 items-center justify-center rounded-full disabled:opacity-40',
                        className,
                    )}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <AddIcon width={iconSize} height={iconSize} />
                </button>
            </Tooltip>
        </>
    );
});
