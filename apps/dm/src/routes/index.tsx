import { createFileRoute } from '@tanstack/react-router';

import { DirectMessages } from '#/components/DirectMessages/DirectMessages.js';

export const Route = createFileRoute('/')({
    component: IndexRoute,
});

/**
 * The whole app. `DirectMessages` owns the list/thread split, the `?channel=` / `?to=` / `?tab=`
 * deep links and the `?panel=1` compact layout, so no further routes are needed — the host changes
 * what is shown by remounting the iframe with a new `src`.
 */
function IndexRoute() {
    return <DirectMessages />;
}
