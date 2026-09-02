import '@dimensiondev/ui/Tooltip.css';

import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { ModalBody } from '@dimensiondev/ui/ModalBody';
import { Menu, MenuItem } from '@headlessui/react';
import { PencilSquareIcon, ShareIcon, TrashIcon } from '@heroicons/react/24/outline';

import type { CatalogCategory } from '#/catalog/types.js';
import { CredentialFormDialogDemo } from '#/components/catalog/chat/CredentialFormDialogDemo.js';
import { ChatCommandMenuDemo } from '#/components/catalog/overlays/ChatCommandMenuDemo.js';
import { InteractiveTippyDemo } from '#/components/catalog/overlays/InteractiveTippyDemo.js';
import { ModalDemo } from '#/components/catalog/overlays/ModalDemo.js';
import { ModalTitleDemo } from '#/components/catalog/overlays/ModalTitleDemo.js';
import { MoreActionMenuDemo } from '#/components/catalog/overlays/MoreActionMenuDemo.js';
import { PopoverDemo } from '#/components/catalog/overlays/PopoverDemo.js';
import { TextOverflowTooltipDemo } from '#/components/catalog/overlays/TextOverflowTooltipDemo.js';
import { TooltipDemo } from '#/components/catalog/overlays/TooltipDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const overlaysCategory: CatalogCategory = {
    slug: 'overlays',
    label: 'Overlays',
    description: 'Modals, popovers, tooltips, and menus.',
    entries: [
        {
            slug: 'modal',
            title: 'Modal',
            description:
                'Live @dimensiondev/ui/Modal — centered dialog with a ModalTitle header and scrollable body. Click to open, since Modal renders a real headlessui Dialog.',
            examples: [
                {
                    render: <ModalDemo />,
                    usage: `import { Modal } from '@dimensiondev/ui/Modal';

<Modal open={open} onClose={onClose} title="Confirm action" enableClose size="xs">
  <div className="p-4 text-sm text-second">Are you sure you want to continue? This cannot be undone.</div>
</Modal>`,
                },
                {
                    label: 'credential form',
                    description:
                        'apps/chat CredentialFormDialog — OKX API-key form on the shared Modal. The panel uses bg-lightBottom / dark:bg-darkBottom so the surface stays opaque over the bg-main/25 backdrop.',
                    render: <CredentialFormDialogDemo />,
                    usage: `import { Modal } from '@dimensiondev/ui/Modal';

<Modal
  open={provider !== null}
  onClose={onClose}
  className="w-[calc(100%-40px)] md:w-[420px]"
  title={info.label}
  enableClose
>
  <form className="flex flex-col gap-4">
    <p className="text-xs text-second">Only you can use these keys. They are never shown again after they are saved.</p>
    {/* Key / Secret / Passphrase */}
  </form>
</Modal>`,
                },
            ],
        },
        {
            slug: 'modal-title',
            title: 'Modal Title',
            description:
                'Live @dimensiondev/ui/ModalTitle — DialogTitle header bar with an optional close or back IconButton. Click to open a real dialog, since ModalTitle requires a Dialog ancestor.',
            examples: [
                {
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

<ModalTitle title="Confirm action" onClose={onClose} />
<ModalTitle title="Confirm action" enableClose={false} enableBack onBack={onBack} />`,
                },
            ],
        },
        {
            slug: 'modal-body',
            title: 'Modal Body',
            description:
                'Live @dimensiondev/ui/ModalBody — padded content container (p-6 pt-0) used as the body under ModalTitle.',
            examples: [
                {
                    render: (
                        <div className="w-[355px] overflow-hidden rounded-xl border border-line bg-lightBottom dark:bg-darkBottom">
                            <div className="px-6 py-4 text-lg font-bold">Confirm action</div>
                            <ModalBody>
                                <p className="text-sm text-second">
                                    Are you sure you want to continue? This cannot be undone.
                                </p>
                            </ModalBody>
                        </div>
                    ),
                    usage: `import { ModalBody } from '@dimensiondev/ui/ModalBody';

<ModalBody>
  <p>Modal content goes here.</p>
</ModalBody>`,
                },
            ],
        },
        {
            slug: 'popover',
            title: 'Popover',
            description:
                'Live @dimensiondev/ui/Popover — bottom sheet with a drag handle and scrollable body. Click to open, since Popover renders a real headlessui Dialog.',
            examples: [
                {
                    render: <PopoverDemo />,
                    usage: `import { Popover } from '@dimensiondev/ui/Popover';

<Popover open={open} onClose={onClose}>
  <div className="flex flex-col gap-2 p-2 pt-4 text-sm">
    <p className="font-medium">Select an option</p>
    <p className="text-second">Sheet content scrolls independently of the page.</p>
  </div>
</Popover>`,
                },
            ],
        },
        {
            slug: 'tooltip',
            title: 'Tooltip',
            description:
                'Live @dimensiondev/ui/Tooltip component, forced open via the visible prop — rounded-lg text-xs bg-gray-800, shown on hover with a delay in production.',
            examples: [
                {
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
            ],
        },
        {
            slug: 'interactive-tippy',
            title: 'Interactive Tippy',
            description:
                'Live @dimensiondev/ui/InteractiveTippy — hover the trigger to open an interactive card (a 1000ms delay in production; this demo uses delay={0}). The panel stays open so you can click inside.',
            examples: [
                {
                    render: (
                        <div className="relative inline-block pt-8">
                            <InteractiveTippyDemo />
                        </div>
                    ),
                    usage: `import { InteractiveTippy } from '@dimensiondev/ui/InteractiveTippy';

<InteractiveTippy content={<ProfileCard />}>
  <span>Hover me</span>
</InteractiveTippy>`,
                },
            ],
        },
        {
            slug: 'text-overflow-tooltip',
            title: 'Text Overflow Tooltip',
            description:
                'Live @dimensiondev/ui/TextOverflowTooltip — tooltip only appears when the child text is truncated. Hover the overflowing line; the short line stays silent.',
            examples: [
                {
                    render: <TextOverflowTooltipDemo />,
                    usage: `import { TextOverflowTooltip } from '@dimensiondev/ui/TextOverflowTooltip';

<TextOverflowTooltip content={fullLabel}>
  <p className="truncate">{fullLabel}</p>
</TextOverflowTooltip>`,
                },
            ],
        },
        {
            slug: 'menu-group',
            title: 'Menu Group',
            description: 'Live @dimensiondev/ui/MenuGroup component.',
            examples: [
                {
                    render: (
                        <Menu>
                            {/* Use false, not undefined — RSC strips undefined, so MenuGroup's default anchor would portal outside the preview. */}
                            <MenuGroup static anchor={false} portal={false}>
                                <MenuItem>
                                    <div className="flex cursor-pointer items-center gap-2 px-4 py-2 hover:bg-lightBg">
                                        <PencilSquareIcon className="size-4" />
                                        <span>Edit</span>
                                    </div>
                                </MenuItem>
                                <MenuItem>
                                    <div className="flex cursor-pointer items-center gap-2 px-4 py-2 hover:bg-lightBg">
                                        <ShareIcon className="size-4" />
                                        <span>Share</span>
                                    </div>
                                </MenuItem>
                                <MenuItem>
                                    <div className="flex cursor-pointer items-center gap-2 px-4 py-2 text-danger hover:bg-lightBg">
                                        <TrashIcon className="size-4" />
                                        <span>Delete</span>
                                    </div>
                                </MenuItem>
                            </MenuGroup>
                        </Menu>
                    ),
                    usage: `import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Menu, MenuItem } from '@headlessui/react';

<Menu>
  <MenuGroup>
    <MenuItem>
      <div className="flex cursor-pointer items-center gap-2 px-4 py-2 hover:bg-lightBg">
        <EditIcon className="size-4" />
        <span>Edit</span>
      </div>
    </MenuItem>
    <MenuItem>
      <div className="flex cursor-pointer items-center gap-2 px-4 py-2 hover:bg-lightBg">
        <ShareIcon className="size-4" />
        <span>Share</span>
      </div>
    </MenuItem>
    <MenuItem>
      <div className="flex cursor-pointer items-center gap-2 px-4 py-2 text-danger hover:bg-lightBg">
        <TrashIcon className="size-4" />
        <span>Delete</span>
      </div>
    </MenuItem>
  </MenuGroup>
</Menu>`,
                },
            ],
        },
        {
            slug: 'more-action-menu',
            title: 'More Action Menu',
            description:
                'Live @dimensiondev/ui/MoreActionMenu — Headless UI Menu wrapper with the standard trigger scale and panel transition. apps/web still wraps this to inject login-modal and hacked-wallet gating.',
            examples: [
                {
                    render: <MoreActionMenuDemo />,
                    usage: `import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';

<MoreActionMenu button={<MoreIcon />}>
  <MenuGroup>
    <MenuItem>Edit</MenuItem>
    <MenuItem>Delete</MenuItem>
  </MenuGroup>
</MoreActionMenu>`,
                },
            ],
        },
        {
            slug: 'chat-command-menu',
            title: 'Chat Command Menu',
            description:
                'Live @dimensiondev/ui/ChatCommandMenu — slash-command overlay anchored above the composer. Hover a row to highlight it.',
            examples: [
                {
                    render: <ChatCommandMenuDemo />,
                    usage: `import { ChatCommandMenu } from '@dimensiondev/ui/ChatCommandMenu';

<ChatCommandMenu
  heading="Commands"
  commands={commands}
  highlightedIndex={highlightedIndex}
  onHover={setHighlightedIndex}
  onSelect={handleSelect}
/>`,
                },
            ],
        },
    ],
};
