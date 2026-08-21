'use client';

import { ArchiveBoxIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';
import { memo, type Ref } from 'react';

interface ChatHistoryDropdownProps {
    onRename: () => void;
    onArchive: () => void;
    onDelete: () => void;
    ref?: Ref<HTMLDivElement>;
}

/**
 * Rename/Archive/Delete popup for one history row. Ported from apps/chat's own
 * ChatHistoryDropdown.tsx now that the history drawer renders host-side in apps/web.
 */
export const ChatHistoryDropdown = memo(function ChatHistoryDropdown({
    onRename,
    onArchive,
    onDelete,
    ref,
}: ChatHistoryDropdownProps) {
    return (
        <div
            ref={ref}
            className="absolute right-0 top-full z-10 mt-1 w-36 overflow-hidden rounded-xl border border-line bg-primaryBottom shadow-popover"
        >
            <button
                type="button"
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-main hover:bg-lightBg"
                onClick={onRename}
            >
                <PencilIcon width={15} height={15} />
                <Trans>Rename</Trans>
            </button>
            <button
                type="button"
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-main hover:bg-lightBg"
                onClick={onArchive}
            >
                <ArchiveBoxIcon width={15} height={15} />
                <Trans>Archive</Trans>
            </button>
            <button
                type="button"
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-danger hover:bg-lightBg"
                onClick={onDelete}
            >
                <TrashIcon width={15} height={15} />
                <Trans>Delete</Trans>
            </button>
        </div>
    );
});
