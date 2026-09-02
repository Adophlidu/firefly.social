'use client';

import { ConditionalLink } from '@dimensiondev/ui/ConditionalLink';
import { memo, useState } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

export const ConditionalLinkDemo = memo(function ConditionalLinkDemo() {
    const [clicks, setClicks] = useState(0);
    return (
        <div className="flex flex-col gap-2">
            <ConditionalLink
                href="#demo"
                className="text-highlight underline"
                onClick={() => setClicks((c) => c + 1)}
                LinkComponent={DemoAnchor}
            >
                href set — renders a link (clicked {clicks}x)
            </ConditionalLink>
            <ConditionalLink href={null} className="text-second" LinkComponent={DemoAnchor}>
                href null — renders a plain span
            </ConditionalLink>
        </div>
    );
});
