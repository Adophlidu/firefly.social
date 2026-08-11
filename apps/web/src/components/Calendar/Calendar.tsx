import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';

import { dynamic } from '#/esm/dynamic.js';

const CalendarCard = dynamic(() => import('#/components/Calendar/CalendarCard.js').then((m) => m.CalendarCard), {
    ssr: false,
    loading: () => <CalendarCardSkeleton />,
});

export function Calendar() {
    return <CalendarCard />;
}
