'use client';

import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { Trans } from '@lingui/react/macro';
import { memo, type Ref } from 'react';

export interface ChatHistoryDropdownProps {
    onRename: () => void;
    /** Omit to hide Archive (e.g. the archived-history list). */
    onArchive?: () => void;
    onDelete: () => void;
    ref?: Ref<HTMLDivElement>;
}

export const ChatHistoryDropdown = memo(function ChatHistoryDropdown({
    onRename,
    onArchive,
    onDelete,
    ref,
}: ChatHistoryDropdownProps) {
    return (
        <div
            ref={ref}
            className="border-line bg-primaryBottom shadow-popover absolute right-0 top-full z-10 mt-1 w-36 overflow-hidden rounded-xl border"
        >
            <button
                type="button"
                className="text-main hover:bg-lightBg flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm"
                onClick={onRename}
            >
                <EditIcon width={15} height={15} />
                <Trans>Rename</Trans>
            </button>
            {onArchive ? (
                <button
                    type="button"
                    className="text-main hover:bg-lightBg flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm"
                    onClick={onArchive}
                >
                    <ArchiveIcon width={15} height={15} />
                    <Trans>Archive</Trans>
                </button>
            ) : null}
            <button
                type="button"
                className="text-danger hover:bg-lightBg flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm"
                onClick={onDelete}
            >
                <DeleteIcon width={15} height={15} />
                <Trans>Delete</Trans>
            </button>
        </div>
    );
});
