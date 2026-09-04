import '@dimensiondev/ui/calendar/CalendarCard.css';

import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';

import type { CatalogCategory } from '#/catalog/types.js';
import { CalendarCardDemo } from '#/components/catalog/product/calendar/CalendarCardDemo.js';
import { CalendarEventItemDemo } from '#/components/catalog/product/calendar/CalendarEventItemDemo.js';
import { CalendarNewsItemDemo } from '#/components/catalog/product/calendar/CalendarNewsItemDemo.js';
import { CalendarPosterImageDemo } from '#/components/catalog/product/calendar/CalendarPosterImageDemo.js';
import { CalendarWeekStripDemo } from '#/components/catalog/product/calendar/CalendarWeekStripDemo.js';

export const calendarCategory: CatalogCategory = {
    slug: 'calendar',
    section: 'product',
    label: 'Calendar',
    description:
        'The right-sidebar Web3 Calendar card — a News/Events tabbed widget over a week strip, composing the Foundation DatePicker primitive. Data (queries, pagination) lives in apps/web; these are the presentational pieces.',
    entries: [
        {
            slug: 'calendar-card',
            title: 'Calendar Card',
            description:
                "Live @dimensiondev/ui/calendar/CalendarCard — the tab-bar + week-strip shell. Tab labels and each tab's body come from props (tabs, renderPanel); the app owns tab/date state and the available-dates query. Import @dimensiondev/ui/calendar/CalendarCard.css once per app. Click the tabs and the calendar icon.",
            examples: [
                {
                    render: <CalendarCardDemo />,
                    usage: `import '@dimensiondev/ui/calendar/CalendarCard.css';
import { CalendarCard } from '@dimensiondev/ui/calendar/CalendarCard';

<CalendarCard
  tabs={[{ id: 'news', label: <Trans>News</Trans> }, { id: 'events', label: <Trans>Events</Trans> }]}
  activeTabId={activeTabId}
  onTabChange={setActiveTabId}
  date={date}
  onDateChange={setDate}
  pickerOpen={open}
  onPickerToggle={setOpen}
  allowedDates={allowedDates}
  onMonthChange={refetchAvailableDates}
  renderPanel={(id) => (id === 'news' ? <NewsList date={date} /> : <EventList date={date} />)}
/>`,
                },
            ],
        },
        {
            slug: 'calendar-week-strip',
            title: 'Calendar Week Strip',
            description:
                'Live @dimensiondev/ui/calendar/CalendarWeekStrip — the row of day circles for the week around `date` plus a calendar button that opens the month-grid DatePicker popover. allowedDates (locale date strings) gates both. Click a day or the icon.',
            examples: [
                {
                    render: <CalendarWeekStripDemo />,
                    usage: `import { CalendarWeekStrip } from '@dimensiondev/ui/calendar/CalendarWeekStrip';

<CalendarWeekStrip
  open={open}
  onToggle={setOpen}
  date={date}
  allowedDates={allowedDates}
  highlightAllowedOnly
  onChange={setDate}
  onMonthChange={refetchAvailableDates}
/>`,
                },
            ],
        },
        {
            slug: 'calendar-event-item',
            title: 'Calendar Event Item',
            description:
                'Live @dimensiondev/ui/calendar/CalendarEventItem — one row of the Events (Luma) tab: host, blurb, location, start time, poster. Takes a ParsedEvent and a LinkComponent; the app owns the query and pagination. Host row is omitted when the event has no host.',
            examples: [
                {
                    render: <CalendarEventItemDemo />,
                    usage: `import { CalendarEventItem } from '@dimensiondev/ui/calendar/CalendarEventItem';

<CalendarEventItem event={event} LinkComponent={Link} posterFallbackSrc={fallbackSrc} />`,
                },
            ],
        },
        {
            slug: 'calendar-news-item',
            title: 'Calendar News Item',
            description:
                'Live @dimensiondev/ui/calendar/CalendarNewsItem — one row of the News (CoinCarp) tab: project, type pill, title, blurb. Date grouping stays in the app-side list.',
            examples: [
                {
                    render: <CalendarNewsItemDemo />,
                    usage: `import { CalendarNewsItem } from '@dimensiondev/ui/calendar/CalendarNewsItem';

<CalendarNewsItem event={event} LinkComponent={Link} />`,
                },
            ],
        },
        {
            slug: 'calendar-poster-image',
            title: 'Calendar Poster Image',
            description:
                'Live @dimensiondev/ui/calendar/CalendarPosterImage — the 156px event-poster thumbnail with a load spinner and a broken-image fallback. The app passes a theme-resolved fallbackSrc.',
            examples: [
                {
                    render: <CalendarPosterImageDemo />,
                    usage: `import { CalendarPosterImage } from '@dimensiondev/ui/calendar/CalendarPosterImage';

<CalendarPosterImage src={event.poster_url} fallbackSrc={isDark ? maskDark : maskLight} />`,
                },
            ],
        },
        {
            slug: 'calendar-card-skeleton',
            title: 'Calendar Card Skeleton',
            description:
                'Live @dimensiondev/ui/CalendarCardSkeleton — loading placeholder for the calendar events/news card, including its tab bar and date picker rows.',
            examples: [
                {
                    render: (
                        <div className="max-h-96 w-full max-w-md overflow-hidden rounded-lg border border-secondaryLine">
                            <CalendarCardSkeleton />
                        </div>
                    ),
                    usage: `import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';

<CalendarCardSkeleton />`,
                },
            ],
        },
    ],
};
