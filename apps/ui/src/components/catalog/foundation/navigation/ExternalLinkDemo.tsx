'use client';

import { ArrowUpRightIcon } from '@dimensiondev/icons/ArrowUpRightIcon';
import { ExternalLink } from '@dimensiondev/ui/ExternalLink';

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
