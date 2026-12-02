'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { MenuButton as HeadlessMenuButton, MenuItem } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useDraftPageTab } from '#/components/Compose/hooks/useDraftPageTab.js';
import { captureScheduleTabClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { DraftPageTab } from '#/types/compose.js';

const tabs = [
    {
        type: DraftPageTab.Draft,
        title: <Trans>Unsent posts</Trans>,
    },
    {
        type: DraftPageTab.Scheduled,
        title: <Trans>Scheduled</Trans>,
    },
];

// Modal header title with a dropdown to switch between the drafts tabs
export const DraftTabs = memo(function DraftTabs() {
    const [currentTab, setCurrentTab] = useDraftPageTab();
    const current = tabs.find((tab) => tab.type === currentTab) ?? tabs[0];

    return (
        <MoreActionMenu
            className="inline-flex"
            menuButton={
                <HeadlessMenuButton className="group -my-1 inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-lg font-bold text-main outline-none transition-colors hover:bg-bg focus-visible:ring-2 focus-visible:ring-highlight">
                    <span className="sr-only">
                        <Trans>Drafts</Trans>
                    </span>
                    {current.title}
                    <ChevronDownIcon className="size-5 shrink-0 transition-transform group-data-[open]:rotate-180" />
                </HeadlessMenuButton>
            }
        >
            <MenuGroup anchor="bottom" dense className="mt-1 min-w-44">
                {tabs.map(({ type, title }) => (
                    <MenuItem key={type}>
                        {({ close }) => (
                            <MenuListItem
                                title={title}
                                trailing={
                                    type === currentTab ? (
                                        <CheckIcon className="size-4 shrink-0 text-highlight" />
                                    ) : null
                                }
                                onClick={() => {
                                    close();
                                    if (type === currentTab) return;
                                    setCurrentTab(type);
                                    if (type === DraftPageTab.Scheduled) captureScheduleTabClickEvent();
                                }}
                            />
                        )}
                    </MenuItem>
                ))}
            </MenuGroup>
        </MoreActionMenu>
    );
});
