import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';

import type { CatalogCategory } from '#/catalog/types.js';

export const calendarCategory: CatalogCategory = {
    slug: 'calendar',
    section: 'product',
    label: 'Calendar',
    description:
        'The right-sidebar Calendar card — a News/Events tabbed widget over a week strip, composing the Foundation DatePicker primitive.',
    entries: [
        {
            slug: 'calendar-card-skeleton',
            title: 'Calendar Card Skeleton',
            description:
                'Live @dimensiondev/ui/CalendarCardSkeleton — loading placeholder for the calendar events/news card, including its tab bar and date picker rows.',
            examples: [
                {
                    render: (
                        <div className="max-h-96 w-full max-w-md overflow-hidden rounded-lg border border-line">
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
