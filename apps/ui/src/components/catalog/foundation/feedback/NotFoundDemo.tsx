'use client';

import { NotFound } from '@dimensiondev/ui/NotFound';
import { memo } from 'react';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';

export const NotFoundDemo = memo(function NotFoundDemo() {
    return (
        <div className="relative flex min-h-80 w-full max-w-sm overflow-hidden rounded-2xl border border-secondaryLine">
            <NotFound
                text="Nothing here."
                header={{ backButton: <span className="text-sm text-second">‹</span>, title: 'Post' }}
                search={{ text: 'Search instead', href: '#search' }}
                LinkComponent={DemoAnchor}
            />
        </div>
    );
});
