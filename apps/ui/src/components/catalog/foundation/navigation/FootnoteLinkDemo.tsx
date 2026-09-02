'use client';

import { FootnoteLink } from '@dimensiondev/ui/FootnoteLink';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

export function FootnoteLinkDemo() {
    return <FootnoteLink href="https://firefly.social" LinkComponent={DemoAnchor} />;
}
