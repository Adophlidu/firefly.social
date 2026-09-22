import { Suspense } from 'react';

import { SearchPredictionFilterSidebar } from '#/components/Search/SearchPredictionFilterSidebar.js';

export default function Page() {
    return (
        // nuqs reads searchParams here. Keep its URL boundary local so it
        // cannot hide the page and both navigation sidebars.
        <Suspense fallback={null}>
            <SearchPredictionFilterSidebar />
        </Suspense>
    );
}
