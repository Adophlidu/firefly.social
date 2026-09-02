'use client';

import { SecondTabs } from '@dimensiondev/ui/SecondTabs';
import { memo } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

const ITEMS = [
    { title: 'Posts', link: '#posts', value: 'posts' },
    { title: 'Replies', link: '#replies', value: 'replies' },
    { title: 'Media', link: '#media', value: 'media' },
];

export const SecondTabsDemo = memo(function SecondTabsDemo() {
    return <SecondTabs current="posts" items={ITEMS} LinkComponent={DemoAnchor} />;
});
