'use client';

import { MentionLink } from '@dimensiondev/ui/MentionLink';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

export function MentionLinkDemo() {
    return <MentionLink handle="vitalik.eth" href="/profile/vitalik.eth" LinkComponent={DemoAnchor} />;
}
