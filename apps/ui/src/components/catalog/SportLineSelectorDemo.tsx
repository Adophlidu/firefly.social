'use client';

import { SportLineSelector } from '@dimensiondev/ui/SportLineSelector';
import { useState } from 'react';

const LINES = [-2.5, -1.5, 0, 1.5, 2.5];

export function SportLineSelectorDemo() {
    const [selectedLine, setSelectedLine] = useState(0);
    return <SportLineSelector lines={LINES} selectedLine={selectedLine} onSelect={setSelectedLine} />;
}
