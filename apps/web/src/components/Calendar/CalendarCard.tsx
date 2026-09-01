'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { classNames } from '@dimensiondev/utils/classNames';
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { isSameDay } from 'date-fns';
import { minBy } from 'lodash-es';
import { useCallback, useEffect, useState } from 'react';

import { DatePickerTab } from '#/components/Calendar/DatePickerTab.js';
import { EventList } from '#/components/Calendar/EventList.js';
import { useAllowedDateStrings, useAvailableDates } from '#/components/Calendar/hooks/useAvailableDates.js';
import { NewsList } from '#/components/Calendar/NewsList.js';
import { EventProvider } from '#/types/calendar.js';

export function CalendarCard() {
    const tabs = [
        {
            label: <Trans>News</Trans>,
            value: 'news',
        },
        {
            label: <Trans>Events</Trans>,
            value: 'events',
        },
    ] as const;

    const [currentTabIndex, setCurrentTabIndex] = useState(0);
    const isNews = currentTabIndex === 0;
    const provider = isNews ? EventProvider.CoinCarp : EventProvider.Luma;
    const [date, setDate] = useState(() => {
        const d = new Date(Math.floor(Date.now() / 1000) * 1000);
        return tabs.map(() => d);
    }); // round to seconds
    const [pickerDate, setPickerDate] = useState(date);
    const [open, setOpen] = useState(false);

    const selectedDate = date[currentTabIndex];

    const { data: allowedDates = EMPTY_LIST } = useAllowedDateStrings(provider, pickerDate[currentTabIndex]);
    const { data: selectableDates = EMPTY_LIST } = useAvailableDates(provider, selectedDate);

    // updater for the current tab's slot of a per-tab Date array
    const replaceCurrentTab = useCallback(
        (next: Date) => (prev: Date[]) => prev.map((x, i) => (i === currentTabIndex ? next : x)),
        [currentTabIndex],
    );

    // the tabs have different available dates, so a date picked on one tab may not exist on the
    // other; once the current tab's dates load, snap an unavailable selection to the nearest one
    useEffect(() => {
        if (!selectableDates.length || selectableDates.some((x) => isSameDay(x, selectedDate))) return;
        const nearest = minBy(selectableDates, (x) => Math.abs(x - selectedDate.getTime()));
        if (nearest === undefined) return;
        const snapped = new Date(nearest);
        setDate(replaceCurrentTab(snapped));
        // keep the picker's month window on the (possibly cross-month) snapped selection
        setPickerDate(replaceCurrentTab(snapped));
    }, [selectableDates, selectedDate, replaceCurrentTab]);

    const onDateChange = useCallback((date: Date) => setDate(replaceCurrentTab(date)), [replaceCurrentTab]);
    const onMonthChange = useCallback((date: Date) => setPickerDate(replaceCurrentTab(date)), [replaceCurrentTab]);

    return (
        <div className="relative flex flex-col rounded-xl">
            <TabGroup selectedIndex={currentTabIndex} onChange={setCurrentTabIndex}>
                <TabList className="calendar-tab-list flex rounded-t-xl bg-[#9250FF80] bg-none px-4 pt-2">
                    {tabs.map((x, i) => (
                        <Tab
                            className={classNames(
                                'flex-1 rounded-t-xl px-4 py-[11px] font-bold leading-none outline-none',
                                {
                                    tabItem: currentTabIndex !== i,
                                    activeTabItem: currentTabIndex === i,
                                },
                            )}
                            key={x.value}
                        >
                            {x.label}
                        </Tab>
                    ))}
                </TabList>
                <DatePickerTab
                    isNews={isNews}
                    open={open}
                    onToggle={setOpen}
                    date={date[currentTabIndex]}
                    allowedDates={allowedDates}
                    highlightAllowedOnly
                    onChange={onDateChange}
                    onMonthChange={onMonthChange}
                />
                <TabPanels className="rounded-b-xl border border-t-0 border-line px-2">
                    <TabPanel>
                        <NewsList date={date[currentTabIndex]} />
                    </TabPanel>
                    <TabPanel>
                        <EventList date={date[currentTabIndex]} />
                    </TabPanel>
                </TabPanels>
            </TabGroup>
        </div>
    );
}
