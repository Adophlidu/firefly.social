'use client';

import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { MenuItem } from '@headlessui/react';
import { PencilSquareIcon, TrashIcon } from '@heroicons/react/24/outline';
import { memo } from 'react';

export const MoreActionMenuDemo = memo(function MoreActionMenuDemo() {
    return (
        <MoreActionMenu
            renderMenu={() => (
                <MenuGroup static anchor={false} portal={false}>
                    <MenuItem>
                        <div className="flex cursor-pointer items-center gap-2 px-4 py-2 hover:bg-lightBg">
                            <PencilSquareIcon className="size-4" />
                            <span>Edit</span>
                        </div>
                    </MenuItem>
                    <MenuItem>
                        <div className="flex cursor-pointer items-center gap-2 px-4 py-2 text-danger hover:bg-lightBg">
                            <TrashIcon className="size-4" />
                            <span>Delete</span>
                        </div>
                    </MenuItem>
                </MenuGroup>
            )}
        />
    );
});
