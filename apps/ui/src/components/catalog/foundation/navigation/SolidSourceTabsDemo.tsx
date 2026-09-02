'use client';

import { SolidSourceTabs } from '@dimensiondev/ui/SolidSourceTabs';
import { useState } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

const SOURCES = [
    { source: 'lens', link: '/bookmarks/lens' },
    { source: 'farcaster', link: '/bookmarks/farcaster' },
    { source: 'twitter', link: '/bookmarks/twitter' },
];

const LABELS: Record<string, string> = {
    lens: 'Lens',
    farcaster: 'Farcaster',
    twitter: 'X',
};

export function SolidSourceTabsDemo() {
    const [active, setActive] = useState('lens');
    return (
        <SolidSourceTabs
            active={active}
            sources={SOURCES}
            onChange={setActive}
            itemRender={(source) => LABELS[source]}
            LinkComponent={DemoAnchor}
        />
    );
}
