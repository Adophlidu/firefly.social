'use client';

import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';

import { DemoAnchor } from '#/components/catalog/foundation/navigation/DemoAnchor.js';
import { CloseIcon } from '#/components/catalog/shared/real-icons.js';

export function BaseMenuItemDemo() {
    return (
        <div className="w-56 rounded-lg border border-secondaryLine">
            <BaseMenuItem
                href="/home"
                isSelected
                collapsed={false}
                menuName="Home"
                icon={<CloseIcon className="size-5" />}
                LinkComponent={DemoAnchor}
            />
            <BaseMenuItem
                href="/explore"
                isSelected={false}
                collapsed={false}
                menuName="Explore"
                icon={<CloseIcon className="size-5" />}
                LinkComponent={DemoAnchor}
            />
        </div>
    );
}
