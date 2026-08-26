'use client';

import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { CheckIcon, ClockIcon } from '@heroicons/react/24/outline';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import type { MediaViewerEntry } from '#/store/useMediaViewerStore.js';

function previewHostLabel(url: string): string {
    try {
        const parsed = new URL(url);
        const path = parsed.pathname.replace(/\/+$/, '');
        return path ? `${parsed.hostname}${path}` : parsed.hostname;
    } catch {
        return url;
    }
}

interface MediaViewerHistoryMenuProps {
    entries: readonly MediaViewerEntry[];
    selectedUrl: string;
    onSelect: (url: string) => void;
}

export const MediaViewerHistoryMenu = memo(function MediaViewerHistoryMenu({
    entries,
    selectedUrl,
    onSelect,
}: MediaViewerHistoryMenuProps) {
    const { t } = useLingui();
    const items: Array<{ entry: MediaViewerEntry; versionNumber: number; isLatest: boolean }> = [];
    for (let index = entries.length - 1; index >= 0; index -= 1) {
        const entry = entries[index];
        if (!entry) continue;
        items.push({
            entry,
            versionNumber: index + 1,
            isLatest: index === entries.length - 1,
        });
    }

    return (
        <Menu>
            <Tooltip content={<Trans>History</Trans>} placement="top">
                <MenuButton aria-label={t`History`} className="rounded p-1 hover:bg-lightBg">
                    <ClockIcon width={18} height={18} className="text-second" />
                </MenuButton>
            </Tooltip>
            <MenuItems
                portal
                anchor="bottom end"
                className="z-modal w-64 overflow-hidden rounded-lg border border-line bg-primaryBottom py-1 shadow-popover"
            >
                {items.map(({ entry, versionNumber, isLatest }) => {
                    const selected = entry.url === selectedUrl;
                    return (
                        <MenuItem key={entry.url}>
                            <button
                                type="button"
                                className={classNames(
                                    'flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-lightBg',
                                    selected ? 'bg-line' : undefined,
                                )}
                                onClick={() => onSelect(entry.url)}
                            >
                                <span className="min-w-0 flex-1">
                                    <span className="flex items-center gap-1.5">
                                        <span className="text-sm font-medium text-main">
                                            <Trans>Version {versionNumber}</Trans>
                                        </span>
                                        {isLatest ? (
                                            <span className="text-xs text-second">
                                                <Trans>Latest</Trans>
                                            </span>
                                        ) : null}
                                    </span>
                                    <span className="block truncate text-xs text-second">
                                        {previewHostLabel(entry.url)}
                                    </span>
                                </span>
                                {selected ? (
                                    <CheckIcon
                                        width={16}
                                        height={16}
                                        strokeWidth={2.5}
                                        className="shrink-0 text-main"
                                    />
                                ) : null}
                            </button>
                        </MenuItem>
                    );
                })}
            </MenuItems>
        </Menu>
    );
});
