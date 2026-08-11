'use client';

import { Empty } from '@dimensiondev/ui/Empty';

export function EmptyDemo() {
    return (
        <Empty
            keyword="vitalik"
            renderTitle={(keyword) => `No results for "${keyword}"`}
            defaultMessage="Try searching for something else."
        />
    );
}
