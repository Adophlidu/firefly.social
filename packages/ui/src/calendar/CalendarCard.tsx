'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';
import { memo, type ReactNode } from 'react';

import { CalendarWeekStrip } from '#/calendar/CalendarWeekStrip.js';

export interface CalendarCardTab {
    id: string;
    label: ReactNode;
}

export interface CalendarCardProps {
    /** Tab bar entries — the app supplies i18n'd labels (e.g. News / Events). */
    tabs: CalendarCardTab[];
    activeTabId: string;
    onTabChange: (id: string) => void;
    /** Selected day, shared by the week strip and the month popover. */
    date: Date;
    onDateChange: (date: Date) => void;
    pickerOpen: boolean;
    onPickerToggle: (open: boolean) => void;
    /** Selectable days as locale date strings — gates the strip and the popover. */
    allowedDates: string[];
    onMonthChange: (date: Date) => void;
    /** Body for the active tab — the app plugs its News / Events lists here. */
    renderPanel: (tabId: string) => ReactNode;
    className?: string;
}

/**
 * The right-sidebar Web3 Calendar card: a tab bar over a {@link CalendarWeekStrip},
 * with each tab's body supplied by `renderPanel`. Presentational — the app owns
 * tab/date state, the available-dates query, and the panel contents (see apps/web
 * `components/Calendar/CalendarCard.tsx`).
 */
export const CalendarCard = memo(function CalendarCard({
    tabs,
    activeTabId,
    onTabChange,
    date,
    onDateChange,
    pickerOpen,
    onPickerToggle,
    allowedDates,
    onMonthChange,
    renderPanel,
    className,
}: CalendarCardProps) {
    const activeIndex = Math.max(
        0,
        tabs.findIndex((tab) => tab.id === activeTabId),
    );

    return (
        <div className={cn('border-line relative flex flex-col rounded-xl border', className)}>
            <TabGroup selectedIndex={activeIndex} onChange={(index) => onTabChange(tabs[index].id)}>
                <TabList className="border-line flex border-b px-1">
                    {tabs.map((tab, index) => (
                        <Tab
                            key={tab.id}
                            className={cn(
                                'text-second hover:text-main text-medium focus-visible:ring-highlight relative flex h-10 flex-1 cursor-pointer items-center justify-center px-4 font-bold leading-none outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset',
                                {
                                    'text-main after:bg-highlight after:absolute after:bottom-0 after:left-1/2 after:h-[3px] after:w-10 after:-translate-x-1/2 after:rounded-full':
                                        index === activeIndex,
                                },
                            )}
                        >
                            {tab.label}
                        </Tab>
                    ))}
                </TabList>
                <CalendarWeekStrip
                    open={pickerOpen}
                    onToggle={onPickerToggle}
                    date={date}
                    allowedDates={allowedDates}
                    highlightAllowedOnly
                    onChange={onDateChange}
                    onMonthChange={onMonthChange}
                />
                <TabPanels className="border-line border-t px-1.5">
                    {tabs.map((tab) => (
                        <TabPanel key={tab.id}>{renderPanel(tab.id)}</TabPanel>
                    ))}
                </TabPanels>
            </TabGroup>
        </div>
    );
});
