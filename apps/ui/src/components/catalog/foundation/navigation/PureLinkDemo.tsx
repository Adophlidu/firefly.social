'use client';

import { PureLink } from '@dimensiondev/ui/PureLink';
import { memo } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

export const PureLinkDemo = memo(function PureLinkDemo() {
    return (
        <PureLink
            url="https://firefly.social"
            title="Firefly"
            description="A multi-chain Web3 social platform."
            className="w-80"
            LinkComponent={DemoAnchor}
        />
    );
});
