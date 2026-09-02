'use client';

import { SolidTabs } from '@dimensiondev/ui/SolidTabs';
import { memo, useState } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

const VALUES = ['Day', 'Week', 'Month'];

export const SolidTabsDemo = memo(function SolidTabsDemo() {
    const [selected, setSelected] = useState('Day');
    return (
        <SolidTabs
            data={VALUES}
            isSelected={(value) => value === selected}
            itemRender={(value) => value}
            onChange={setSelected}
            link={(value) => `#${value.toLowerCase()}`}
            LinkComponent={DemoAnchor}
        />
    );
});
