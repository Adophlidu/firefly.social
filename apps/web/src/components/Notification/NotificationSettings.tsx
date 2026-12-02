'use client';

import type { SORTED_NOTIFICATION_TABS } from '@dimensiondev/constants/computed';
import { UNIFIED_NOTIFICATION_TYPES } from '@dimensiondev/constants/computed';
import { NotificationTab as Tab, NotificationType } from '@dimensiondev/enums';
import { FilterIcon } from '@dimensiondev/icons/FilterIcon';
import { Switch } from '@dimensiondev/ui/Switch';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useCallback, useMemo } from 'react';

import { TypeFilter } from '#/components/TypeFilter/index.js';
import {
    captureQualityFilterOffEvent,
    captureTypeFilterClickEvent,
} from '#/providers/telemetry/captureFilterTabEvent.js';
import { useNotificationStateStore } from '#/store/useNotificationStore.js';

type NotificationSettingsTab = (typeof SORTED_NOTIFICATION_TABS)[number];

interface NotificationTypeOption {
    type: NotificationType;
    text: React.ReactNode;
    types: NotificationType[];
}

const COMMENT_OR_MENTION: NotificationTypeOption = {
    type: NotificationType.Comment,
    text: <Trans>Comment or mention</Trans>,
    types: [NotificationType.Comment, NotificationType.Mention],
};

const REPOST_OR_QUOTE: NotificationTypeOption = {
    type: NotificationType.Mirror,
    text: <Trans>Repost or quote</Trans>,
    types: [NotificationType.Mirror, NotificationType.Quote],
};

const LIKE: NotificationTypeOption = {
    type: NotificationType.Reaction,
    text: <Trans id="action-like">Like</Trans>,
    types: [NotificationType.Reaction, NotificationType.LikeSwap, ...UNIFIED_NOTIFICATION_TYPES],
};

const FOLLOW: NotificationTypeOption = {
    type: NotificationType.Follow,
    text: <Trans>Follow</Trans>,
    types: [NotificationType.Follow],
};

const COLLECT: NotificationTypeOption = {
    type: NotificationType.Act,
    text: <Trans>Collect</Trans>,
    types: [NotificationType.Act],
};

const TIP: NotificationTypeOption = {
    type: NotificationType.Tips,
    text: <Trans>Tip</Trans>,
    types: [NotificationType.Tips],
};

const SCHEDULE: NotificationTypeOption = {
    type: NotificationType.Schedule,
    text: <Trans>Schedule</Trans>,
    types: [NotificationType.Schedule],
};

const REWARD: NotificationTypeOption = {
    type: NotificationType.PredictionReward,
    text: <Trans>Rewards</Trans>,
    types: [NotificationType.PredictionReward],
};

const TAB_MENU_ITEMS: Record<NotificationSettingsTab, NotificationTypeOption[]> = {
    [Tab.All]: [COMMENT_OR_MENTION, REPOST_OR_QUOTE, LIKE, FOLLOW, COLLECT, TIP, SCHEDULE, REWARD],
    [Tab.Me]: [COMMENT_OR_MENTION, REPOST_OR_QUOTE],
    [Tab.Reactions]: [LIKE, REPOST_OR_QUOTE, FOLLOW, COLLECT],
    [Tab.Firefly]: [TIP, SCHEDULE, REWARD],
    // Trades rows have no sub-filters yet (copy + perps types only).
    [Tab.Trades]: [],
    [Tab.Lens]: [COMMENT_OR_MENTION, REPOST_OR_QUOTE, LIKE, FOLLOW, COLLECT],
    [Tab.Farcaster]: [COMMENT_OR_MENTION, REPOST_OR_QUOTE, LIKE, FOLLOW],
};

/**
 * Tabs whose merged social lists still pass the quality filter to their
 * provider query. The pure-v2 tabs ignore the flag, so the switch is dead
 * there and stays hidden. The Lens tab's switch shares the All tab's flag:
 * both tabs render the same direct Lens provider rows.
 */
const QUALITY_FILTER_TABS = new Set<NotificationSettingsTab>([Tab.All, Tab.Me, Tab.Reactions, Tab.Lens]);
const QUALITY_FILTER_FLAG_TAB: Partial<Record<NotificationSettingsTab, NotificationSettingsTab>> = {
    [Tab.Lens]: Tab.All,
};

export function NotificationSettings({ tab }: { tab: NotificationSettingsTab }) {
    const { setTypes, setEnableQualityFilter, ...typesState } = useNotificationStateStore();
    const { types: selectedTypes } = typesState[tab];
    const showQualityFilter = QUALITY_FILTER_TABS.has(tab);
    const qualityFlagTab = QUALITY_FILTER_FLAG_TAB[tab] ?? tab;
    const enableQualityFilter = typesState[qualityFlagTab].enableQualityFilter;

    const onSwitch = useCallback(
        (state: boolean) => {
            setEnableQualityFilter(qualityFlagTab, state);
            if (!state) captureQualityFilterOffEvent();
        },
        [qualityFlagTab, setEnableQualityFilter],
    );

    const menuItems = useMemo(() => TAB_MENU_ITEMS[tab], [tab]);

    const filterOptions = useMemo(() => {
        return menuItems.map((type) => ({
            value: type.type,
            label: type.text,
        }));
    }, [menuItems]);

    const selectedOptions = useMemo(() => {
        return menuItems
            .filter((item) => item.types.every((type) => selectedTypes.includes(type)))
            .map((item) => item.type);
    }, [selectedTypes, menuItems]);

    const handleOptionsChange = useCallback(
        (options: string[]) => {
            const selectedTypes = menuItems.filter((item) => options.includes(item.type)).flatMap((item) => item.types);
            setTypes(tab, selectedTypes);
        },
        [menuItems, setTypes, tab],
    );

    // Trades has no type filters and no quality filter: no popover at all.
    if (menuItems.length === 0 && !showQualityFilter) return null;

    return (
        <Popover className="relative flex items-center justify-center">
            <Tooltip content={<Trans>Filter</Trans>} placement="top">
                <PopoverButton
                    aria-label={t`Filter`}
                    className="rounded p-2 outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                >
                    <FilterIcon className="size-6 shrink-0 text-secondary" width={24} height={24} />
                </PopoverButton>
            </Tooltip>
            <PopoverPanel className="absolute right-0 top-10 z-50 flex min-w-[320px] flex-col gap-2 rounded-lg bg-lightBottom text-main shadow-lightS3 dark:bg-darkBottom">
                <div className={'flex flex-col gap-4 p-4'}>
                    {showQualityFilter ? (
                        <div className="flex justify-between">
                            <span className="text-sm font-semibold">
                                <Trans>Quality filter</Trans>
                            </span>
                            <Switch checked={enableQualityFilter} onChange={onSwitch} size="sm" />
                        </div>
                    ) : null}
                    {menuItems.length > 0 ? (
                        <TypeFilter
                            multiple
                            title={
                                // No ticked type means every type is shown, so say so instead of leaving it implied.
                                <div className="flex items-center justify-between">
                                    <Trans>Show only</Trans>
                                    {selectedTypes.length ? (
                                        <button
                                            type="button"
                                            className="text-highlight outline-none hover:opacity-80 focus-visible:underline"
                                            onClick={() => {
                                                setTypes(tab, []);
                                                captureTypeFilterClickEvent('all');
                                            }}
                                        >
                                            <Trans>Show all</Trans>
                                        </button>
                                    ) : (
                                        <span className="text-third">
                                            <Trans>Showing all</Trans>
                                        </span>
                                    )}
                                </div>
                            }
                            options={filterOptions}
                            selectedOptions={selectedOptions}
                            onOptionsChange={handleOptionsChange}
                        />
                    ) : null}
                </div>
            </PopoverPanel>
        </Popover>
    );
}
