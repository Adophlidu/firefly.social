'use client';

import { SourceNav } from '@dimensiondev/ui/SourceNav';
import { memo, useState } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

const SOURCES = ['Farcaster', 'Lens', 'Twitter'];

export const SourceNavDemo = memo(function SourceNavDemo() {
    const [source, setSource] = useState(SOURCES[0]);
    return (
        <SourceNav
            source={source}
            sources={SOURCES}
            urlResolver={(s) => `#${s.toLowerCase()}`}
            nameResolver={(s) => s}
            LinkComponent={DemoAnchor}
            onClickCapture={(event) => {
                const target = event.target as HTMLElement;
                const text = target.textContent;
                const match = SOURCES.find((s) => s === text);
                if (match) setSource(match);
            }}
        />
    );
});
