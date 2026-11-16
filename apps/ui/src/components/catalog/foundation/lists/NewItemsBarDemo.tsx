'use client';

import { NewItemsBar } from '@dimensiondev/ui/NewItemsBar';
import { useState } from 'react';

export function NewItemsBarDemo() {
    const [count, setCount] = useState(35);

    return (
        <div className="flex w-full max-w-[600px] flex-col border-x border-t border-line">
            <NewItemsBar count={1} onClick={() => {}} />
            <NewItemsBar count={count} onClick={() => setCount((value) => value + 1)} />
        </div>
    );
}
