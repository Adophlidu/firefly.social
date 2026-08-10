'use client';

import { NumberSelector } from '@dimensiondev/ui/NumberSelector';
import { memo, useState } from 'react';

export const NumberSelectorDemo = memo(function NumberSelectorDemo() {
    const [value, setValue] = useState(3);
    return <NumberSelector label="Days" value={value} numbers={{ min: 0, max: 7 }} onChange={setValue} />;
});
