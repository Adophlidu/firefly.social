import '@dimensiondev/ui/Tooltip.css';

import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Menu, MenuItem } from '@headlessui/react';

import type { CatalogCategory } from '#/catalog/types.js';
import { ModalTitleDemo } from '#/components/catalog/ModalTitleDemo.js';
import { CloseIcon } from '#/components/catalog/real-icons.js';
import { Swatch } from '#/components/catalog/Swatch.js';
import { TooltipDemo } from '#/components/catalog/TooltipDemo.js';

export const overlaysCategory: CatalogCategory = {
    slug: 'overlays',
    label: 'Overlays',
    description: 'Modals, popovers, tooltips, and menus.',
    entries: [
        {
            slug: 'modal',
            title: 'Modal',
            description:
                'Static style reference only. Centered dialog, rounded-md md:rounded-xl bg-lightBottom dark:bg-darkBottom.',
            render: (
                <div className="w-[355px] overflow-hidden rounded-xl border border-line bg-lightBottom dark:bg-darkBottom">
                    <div className="flex items-center justify-between border-b border-line px-4 py-3">
                        <span className="font-bold">Confirm action</span>
                        <CloseIcon className="size-5 text-second" />
                    </div>
                    <div className="p-4 text-sm text-second">
                        Are you sure you want to continue? This cannot be undone.
                    </div>
                </div>
            ),
            usage: `<div className="w-[355px] overflow-hidden rounded-xl border border-line bg-lightBottom dark:bg-darkBottom">
  <div className="flex items-center justify-between border-b border-line px-4 py-3">
    <span className="font-bold">Confirm action</span>
    <CloseIcon className="size-5 text-second" />
  </div>
  <div className="p-4 text-sm text-second">Are you sure you want to continue? This cannot be undone.</div>
</div>`,
        },
        {
            slug: 'modal-title',
            title: 'Modal Title',
            description:
                'Live @dimensiondev/ui/ModalTitle — DialogTitle header bar with an optional close or back IconButton. Click to open a real dialog, since ModalTitle requires a Dialog ancestor.',
            render: (
                <>
                    <Swatch label="close">
                        <ModalTitleDemo variant="close" />
                    </Swatch>
                    <Swatch label="back">
                        <ModalTitleDemo variant="back" />
                    </Swatch>
                </>
            ),
            usage: `import { ModalTitle } from '@dimensiondev/ui/ModalTitle';

<ModalTitle title="Confirm action" closeTooltip="Close" onClose={onClose} />
<ModalTitle title="Confirm action" enableClose={false} enableBack backTooltip="Back" onBack={onBack} />`,
        },
        {
            slug: 'popover',
            title: 'Popover',
            description:
                'Static style reference only. Bottom sheet, rounded-2xl border border-line bg-primaryBottom, with a drag handle and scrollable body.',
            render: (
                <div className="w-full max-w-[420px] rounded-2xl border border-line bg-primaryBottom p-3 shadow-[0px_4px_30px_0px_rgba(0,0,0,0.04)] dark:shadow-[0px_8px_20px_0px_rgba(255,255,255,0.04)]">
                    <div className="mx-auto mb-2 h-1 w-12 rounded-full bg-main" />
                    <div className="flex flex-col gap-2 p-2 text-sm">
                        <p className="font-medium">Select an option</p>
                        <p className="text-second">Sheet content scrolls independently of the page.</p>
                    </div>
                </div>
            ),
            usage: `<div className="w-full max-w-[420px] rounded-2xl border border-line bg-primaryBottom p-3 shadow-[0px_4px_30px_0px_rgba(0,0,0,0.04)] dark:shadow-[0px_8px_20px_0px_rgba(255,255,255,0.04)]">
  <div className="mx-auto mb-2 h-1 w-12 rounded-full bg-main" />
  <div className="flex flex-col gap-2 p-2 text-sm">
    <p className="font-medium">Select an option</p>
    <p className="text-second">Sheet content scrolls independently of the page.</p>
  </div>
</div>`,
        },
        {
            slug: 'tooltip',
            title: 'Tooltip',
            description:
                'Live @dimensiondev/ui/Tooltip component, forced open via the visible prop — rounded-lg text-xs bg-gray-800, shown on hover with a delay in production.',
            render: (
                <div className="relative inline-block pt-8">
                    <TooltipDemo />
                </div>
            ),
            usage: `import '@dimensiondev/ui/Tooltip.css';

import { Tooltip } from '@dimensiondev/ui/Tooltip';

<Tooltip content="Helpful hint">
  <span className="cursor-default rounded-lg border border-line px-2.5 py-1 text-xs leading-6 tracking-wide">
    Hover me
  </span>
</Tooltip>`,
        },
        {
            slug: 'menu-group',
            title: 'Menu Group',
            description: 'Live @dimensiondev/ui/MenuGroup component.',
            render: (
                <Menu>
                    <MenuGroup static anchor={undefined}>
                        <MenuItem>
                            <div className="cursor-pointer px-4 py-2 hover:bg-lightBg">Edit</div>
                        </MenuItem>
                        <MenuItem>
                            <div className="cursor-pointer px-4 py-2 hover:bg-lightBg">Share</div>
                        </MenuItem>
                        <MenuItem>
                            <div className="cursor-pointer px-4 py-2 text-danger hover:bg-lightBg">Delete</div>
                        </MenuItem>
                    </MenuGroup>
                </Menu>
            ),
            usage: `import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Menu, MenuItem } from '@headlessui/react';

<Menu>
  <MenuGroup>
    <MenuItem>
      <div className="cursor-pointer px-4 py-2 hover:bg-lightBg">Edit</div>
    </MenuItem>
    <MenuItem>
      <div className="cursor-pointer px-4 py-2 hover:bg-lightBg">Share</div>
    </MenuItem>
    <MenuItem>
      <div className="cursor-pointer px-4 py-2 text-danger hover:bg-lightBg">Delete</div>
    </MenuItem>
  </MenuGroup>
</Menu>`,
        },
    ],
};
