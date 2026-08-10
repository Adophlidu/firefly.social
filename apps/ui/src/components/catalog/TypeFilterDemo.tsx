'use client';

import { TypeFilter } from '@dimensiondev/ui/TypeFilter';
import { memo, useState } from 'react';

const OPTIONS = [
    { value: 'posts', label: 'Posts' },
    { value: 'replies', label: 'Replies' },
    { value: 'media', label: 'Media' },
];

export const TypeFilterDemo = memo(function TypeFilterDemo() {
    const [selected, setSelected] = useState<string[]>(['posts']);
    return (
        <TypeFilter
            multiple
            title="Type filter"
            signInLabel="Sign in"
            options={OPTIONS}
            selectedOptions={selected}
            onOptionsChange={setSelected}
        />
    );
});
