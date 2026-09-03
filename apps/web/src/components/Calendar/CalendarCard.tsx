'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { CalendarCard as CalendarCardUI } from '@dimensiondev/ui/calendar/CalendarCard';
import { EventProvider } from '@dimensiondev/ui/calendar/calendarTypes';
import { Trans } from '@lingui/react/macro';
import { isSameDay } from 'date-fns';
import { minBy } from 'lodash-es';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { EventList } from '#/components/Calendar/EventList.js';
import { useAllowedDateStrings, useAvailableDates } from '#/components/Calendar/hooks/useAvailableDates.js';
import { NewsList } from '#/components/Calendar/NewsList.js';

const TAB_IDS = ['news', 'events'] as const;

export function CalendarCard() {
    const tabs = useMemo(
        () => [
            { id: 'news', label: <Trans>News</Trans> },
            { id: 'events', label: <Trans>Events</Trans> },
        ],
        [],
    );

    const [currentTabIndex, setCurrentTabIndex] = useState(0);
    const isNews = currentTabIndex === 0;
    const provider = isNews ? EventProvider.CoinCarp : EventProvider.Luma;

    const [date, setDate] = useState(() => {
        const d = new Date(Math.floor(Date.now() / 1000) * 1000); // round to seconds
        return TAB_IDS.map(() => d);
    });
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
        <CalendarCardUI
            tabs={tabs}
            activeTabId={TAB_IDS[currentTabIndex]}
            onTabChange={(id) => setCurrentTabIndex(id === 'news' ? 0 : 1)}
            date={date[currentTabIndex]}
            onDateChange={onDateChange}
            pickerOpen={open}
            onPickerToggle={setOpen}
            allowedDates={allowedDates}
            onMonthChange={onMonthChange}
            renderPanel={(id) =>
                id === 'news' ? (
                    <NewsList date={date[currentTabIndex]} />
                ) : (
                    <EventList date={date[currentTabIndex]} />
                )
            }
        />
    );
}
