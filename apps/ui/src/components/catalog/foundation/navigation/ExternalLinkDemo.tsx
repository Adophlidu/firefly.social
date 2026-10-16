'use client';

import { ExternalLink } from '@dimensiondev/ui/ExternalLink';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

export function ExternalLinkDemo() {
    return (
        <ExternalLink
            title="https://firefly.social"
            externalIcon={<ArrowUpRightIcon aria-hidden className="ml-0.5 inline-block size-3 align-baseline" />}
            LinkComponent={DemoAnchor}
        />
    );
}
