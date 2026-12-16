import '@dimensiondev/ui/Tooltip.css';

import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { ModalBody } from '@dimensiondev/ui/ModalBody';
import { Menu, MenuItem } from '@headlessui/react';

import { type CatalogCategory, usageFromDemo } from '#/catalog/types.js';
import { BottomSheetDemo } from '#/components/catalog/foundation/overlays/BottomSheetDemo.js';
import { ComposeErrorHoverDemo } from '#/components/catalog/foundation/overlays/ComposeErrorHoverDemo.js';
import { DropdownMenuDemo } from '#/components/catalog/foundation/overlays/DropdownMenuDemo.js';
import { EnsListHoverDemo } from '#/components/catalog/foundation/overlays/EnsListHoverDemo.js';
import {
    ChannelHoverDemo,
    FeedChannelHoverDemo,
    FeedProfileHoverDemo,
    HoverCardSkeletonDemo,
    ProfileHoverDemo,
    TokenHoverDemo,
} from '#/components/catalog/foundation/overlays/EntityHoverDemo.js';
import { InteractiveTippyDemo } from '#/components/catalog/foundation/overlays/InteractiveTippyDemo.js';
import { MenuListItemDemo } from '#/components/catalog/foundation/overlays/MenuListItemDemo.js';
import { ModalAnatomyDemo } from '#/components/catalog/foundation/overlays/ModalAnatomyDemo.js';
import { ModalCompositionDemo } from '#/components/catalog/foundation/overlays/ModalCompositionDemo.js';
import { ModalDemo } from '#/components/catalog/foundation/overlays/ModalDemo.js';
import { ModalTitleDemo } from '#/components/catalog/foundation/overlays/ModalTitleDemo.js';
import { ModalWithFieldsDemo } from '#/components/catalog/foundation/overlays/ModalWithFieldsDemo.js';
import { MoreActionMenuDemo } from '#/components/catalog/foundation/overlays/MoreActionMenuDemo.js';
import { PerpsMarketHoverDemo } from '#/components/catalog/foundation/overlays/PerpsMarketHoverDemo.js';
import { PopoverDemo } from '#/components/catalog/foundation/overlays/PopoverDemo.js';
import { ResponsiveModalDemo } from '#/components/catalog/foundation/overlays/ResponsiveModalDemo.js';
import { TextOverflowTooltipDemo } from '#/components/catalog/foundation/overlays/TextOverflowTooltipDemo.js';
import { TokenSecurityHoverDemo } from '#/components/catalog/foundation/overlays/TokenSecurityHoverDemo.js';
import { CollapsibleTooltipDemo, TooltipDemo } from '#/components/catalog/foundation/overlays/TooltipDemo.js';
import { UserListHoverDemo } from '#/components/catalog/foundation/overlays/UserListHoverDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const overlaysCategory: CatalogCategory = {
    slug: 'overlays',
    section: 'foundation',
    label: 'Overlays',
    description: 'Modals, popovers, tooltips, and menus.',
    entries: [
        {
            slug: 'popover',
            title: 'Popover',
            description:
                'Live @dimensiondev/ui/Popover — anchored overlay panel built on Radix UI. Keyboard accessible with arrow keys and Escape. Click to toggle.',
            examples: [
                {
                    render: <PopoverDemo />,
                    usage: usageFromDemo('foundation/overlays/PopoverDemo.tsx', 'PopoverDemo'),
                },
            ],
        },
        {
            slug: 'dropdown-menu',
            title: 'Dropdown Menu',
            description:
                'Live @dimensiondev/ui/DropdownMenu — composable menu with items, checkboxes, radio groups, separators, labels, shortcuts and nested submenus. Built on Radix UI with full keyboard navigation.',
            examples: [
                {
                    render: <DropdownMenuDemo />,
                    usage: usageFromDemo('foundation/overlays/DropdownMenuDemo.tsx', 'DropdownMenuDemo'),
                },
            ],
        },
        {
            slug: 'modal',
            title: 'Modal',
            description:
                'Live @dimensiondev/ui/Modal — centered dialog with a ModalTitle header and scrollable body. Below md a titled Modal is a bottom sheet instead: full width, pinned to the bottom edge, rounded top with a drag handle, at most 90% of the screen with the body scrolling under the title and padded for the home indicator. Click to open, since Modal renders a real headlessui Dialog. Rules: /ui/guidelines/modal.',
            examples: [
                {
                    render: <ModalDemo />,
                    usage: `import { Modal } from '@dimensiondev/ui/Modal';

<Modal open={open} onClose={onClose} title="Confirm action" enableClose size="xs">
  <div className="p-4 text-sm text-second">Are you sure you want to continue? This cannot be undone.</div>
</Modal>`,
                },
                {
                    label: 'Anatomy',
                    description:
                        'Modal is the root; the surface is split into ModalPanel > ModalHeader (drag handle + ModalTitle), ModalBody and ModalFooter. Each part sets a data-slot, so a parent can style it without extra props. The props API above is a thin wrapper that renders ModalPanel, ModalHeader, ModalTitle and ModalBody for you.',
                    render: <ModalAnatomyDemo />,
                    usage: `<Modal>                         {/* Dialog, backdrop, modal stack, Escape */}
  <ModalPanel>                  {/* data-slot="modal-panel": surface, width, bottom sheet */}
    <ModalHeader>               {/* data-slot="modal-header": drag handle + title area */}
      <ModalTitle />            {/* data-slot="modal-title": DialogTitle + close/back button */}
    </ModalHeader>
    <ModalBody />               {/* data-slot="modal-body" */}
    <ModalFooter />             {/* data-slot="modal-footer" */}
  </ModalPanel>
</Modal>`,
                },
                {
                    label: 'Composition',
                    description:
                        'Leave out the title prop and Modal renders its children untouched, so you place the parts yourself. Use it when a modal needs a footer or a custom header. Existing call sites keep the props API and need no change.',
                    render: <ModalCompositionDemo />,
                    usage: `import { Modal } from '@dimensiondev/ui/Modal';
import { ModalBody } from '@dimensiondev/ui/ModalBody';
import { ModalFooter } from '@dimensiondev/ui/ModalFooter';
import { ModalHeader } from '@dimensiondev/ui/ModalHeader';
import { ModalPanel } from '@dimensiondev/ui/ModalPanel';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';

<Modal open={open} onClose={onClose}>
  <ModalPanel size="sm">
    <ModalHeader>
      <ModalTitle enableClose onClose={onClose}>Delete draft</ModalTitle>
    </ModalHeader>
    <ModalBody>
      <p>This draft and its attachments will be removed for good.</p>
    </ModalBody>
    <ModalFooter>
      <ActionButton variant="secondary" onClick={onClose}>Cancel</ActionButton>
      <ActionButton variant="danger" onClick={onClose}>Delete</ActionButton>
    </ModalFooter>
  </ModalPanel>
</Modal>`,
                },
            ],
        },
        {
            slug: 'modal-parts',
            title: 'Modal Parts',
            description:
                'Live @dimensiondev/ui/ModalPanel, ModalHeader and ModalFooter — the layout parts of a composed Modal, next to ModalTitle and ModalBody. ModalPanel is the surface, ModalHeader holds the bottom-sheet drag handle and the title, ModalFooter is the action row. See Modal for the live composition.',
            examples: [
                {
                    render: <ModalAnatomyDemo />,
                    usage: `import { ModalFooter } from '@dimensiondev/ui/ModalFooter';
import { ModalHeader } from '@dimensiondev/ui/ModalHeader';
import { ModalPanel } from '@dimensiondev/ui/ModalPanel';

<ModalPanel size="xs">
  <ModalHeader showHandle={false}>…</ModalHeader>
  <ModalFooter>…</ModalFooter>
</ModalPanel>`,
                },
            ],
        },
        {
            slug: 'modal-with-fields',
            title: 'Modal with fields',
            description:
                'A bg-bgModal panel holding the standard fields: FormInput, FormTextarea, an amount row with a token selector, and the schedule date and time pickers. The panel is white in light mode and every field fills with bg-bg, with no resting border, text-base type, and px-4 padding, so fields never disappear into the panel or sit on the edge. The footer is a plain ModalFooter: no shadow, no own background. Rules: /ui/guidelines/modal.',
            examples: [
                {
                    render: <ModalWithFieldsDemo />,
                    usage: usageFromDemo('foundation/overlays/ModalWithFieldsDemo.tsx', 'ModalWithFieldsDemo'),
                },
            ],
        },
        {
            slug: 'modal-title',
            title: 'Modal Title',
            description:
                'Live @dimensiondev/ui/ModalTitle — DialogTitle header bar with an optional close or back IconButton; the heading is the title prop or the children. Click to open a real dialog, since ModalTitle requires a Dialog ancestor.',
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
                            <Swatch label="close to back">
                                <ModalTitleDemo variant="steps" />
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
                'Live @dimensiondev/ui/ModalBody — padded content container (p-6 pt-0) used as the body under ModalTitle. Accepts div props and sets data-slot="modal-body".',
            examples: [
                {
                    render: (
                        <div className="w-[355px] overflow-hidden rounded-xl border border-secondaryLine bg-bgModal">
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
            slug: 'responsive-modal',
            title: 'Responsive Modal',
            description:
                'Live @dimensiondev/ui/ResponsiveModal — titled dialog that is a centered Modal from md up and a BottomSheet below. The sheet never shows a close control (drag handle + backdrop dismiss); enableBack still works on both breakpoints. Prefer this over hand-rolling useIsMedium + Modal/BottomSheet. Rules: /ui/guidelines/modal.',
            examples: [
                {
                    render: <ResponsiveModalDemo />,
                    usage: usageFromDemo('foundation/overlays/ResponsiveModalDemo.tsx', 'ResponsiveModalDemo'),
                },
            ],
        },
        {
            slug: 'bottom-sheet',
            title: 'Bottom Sheet',
            description:
                'Live @dimensiondev/ui/BottomSheet — bottom sheet with a drag handle and scrollable body, the mobile counterpart of Modal. Click to open, since BottomSheet renders a real headlessui Dialog. Prefer ResponsiveModal when the sheet is the mobile half of a titled dialog. Pass modal={false} for menu sheets (MoreActionMenu) so Dialog does not inert or scroll-lock the page underneath. Pass fillHeight when the panel has a fixed height and the body holds its own flex-1 scroller (a virtual list).',
            examples: [
                {
                    render: <BottomSheetDemo />,
                    usage: `import { BottomSheet } from '@dimensiondev/ui/BottomSheet';

<BottomSheet open={open} onClose={onClose}>
  <div className="flex flex-col gap-2 p-2 pt-4 text-sm">
    <p className="font-medium">Select an option</p>
    <p className="text-second">Sheet content scrolls independently of the page.</p>
  </div>
</BottomSheet>`,
                },
            ],
        },
        {
            slug: 'tooltip',
            title: 'Tooltip',
            description:
                'Live @dimensiondev/ui/Tooltip component, forced open via the visible prop — rounded-lg text-xs bg-gray-800, shown on hover with a delay in production. alwaysVisible drops the built-in skin (the touch-device gate plus the !important box rules) so a narrow embed can style the box itself, enableOnMobile keeps it mounted on touch devices, and maxLines clamps overflowing text with a "View more" / "View less" toggle (enabling interactive hover and resetting to collapsed on close). The default skin hides tooltips on touch/no-hover devices (via @media(hover:none)) rather than by viewport width, so tooltips remain visible in narrow containers like chat panels on desktop.',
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
  <span className="cursor-default rounded-lg border border-secondaryLine px-2.5 py-1 text-xs leading-6 tracking-wide">
    Hover me
  </span>
</Tooltip>`,
                },
                {
                    render: (
                        <div className="relative inline-block pt-8">
                            <TooltipDemo alwaysVisible />
                        </div>
                    ),
                    usage: `<Tooltip
  alwaysVisible
  enableOnMobile
  placement="top"
  offset={[0, 4]}
  delay={[700, 0]}
  zIndex={50}
  className="!rounded-md !bg-main !text-xs !text-primaryBottom [&_.tippy-content]:px-3 [&_.tippy-content]:py-1.5"
  content="Helpful hint"
>
  <span>Hover me</span>
</Tooltip>`,
                },
                {
                    render: (
                        <div className="relative inline-block pb-4">
                            <CollapsibleTooltipDemo />
                        </div>
                    ),
                    usage: `<Tooltip placement="bottom" maxLines={10} content={names.join(', ')}>
  <span>Hover for long list</span>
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
            slug: 'entity-hover',
            title: 'Entity Hover',
            description:
                'Live @dimensiondev/ui/EntityHoverCard — hover a profile, channel, or token name to open its card. Each hover waits briefly before opening, and the card stays open long enough to move onto it. Site mentions and cashtags use it, and so do chat profile and club chips.',
            examples: [
                {
                    label: 'profile',
                    description:
                        'The card a feed name or avatar opens. The site fills the bio, badges and follow button; the layout lives here.',
                    render: <FeedProfileHoverDemo />,
                    usage: `import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { ProfileHoverCard } from '@dimensiondev/ui/hover-card/ProfileHoverCard';

<EntityHoverCard maxWidth={350} content={
  <ProfileHoverCard
    source={profile.source}
    displayName={profile.displayName}
    handle={profile.handle}
    avatarUrl={profile.pfp}
    href={profileUrl}
    followingCount={profile.followingCount}
    followerCount={profile.followerCount}
    bio={<BioMarkup>{profile.bio}</BioMarkup>}
    badges={<ProfileVerifyBadge profile={profile} />}
    action={<FollowButton profile={profile} />}
    LinkComponent={Link}
  />
}>
  <span>dankshard</span>
</EntityHoverCard>`,
                },
                {
                    label: 'channel',
                    description:
                        'The card a channel tag opens. Opening it while the profile card is up replaces that card.',
                    render: <FeedChannelHoverDemo />,
                    usage: `import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { ChannelHoverCard } from '@dimensiondev/ui/hover-card/ChannelHoverCard';

<EntityHoverCard maxWidth={350} content={
  <ChannelHoverCard
    source={channel.source}
    name={channel.name}
    href={channelUrl}
    imageUrl={channel.imageUrl}
    subtitle={\`/\${channel.id}\`}
    description={<BioMarkup>{channel.description}</BioMarkup>}
    followerCount={channel.followerCount}
    audience="followers"
    action={<ToggleFollowChannelButton channel={channel} />}
    LinkComponent={Link}
  />
}>
  <span>/base</span>
</EntityHoverCard>`,
                },
                {
                    label: 'loading',
                    description:
                        'Shown while the profile or channel loads. Its rows match the loaded card, so nothing shifts when data arrives.',
                    render: <HoverCardSkeletonDemo />,
                    usage: `import { EntityHoverCardSkeleton } from '@dimensiondev/ui/hover-card/EntityHoverCardSkeleton';

<EntityHoverCardSkeleton />`,
                },
                {
                    label: 'profile link preview',
                    description:
                        'The compact card a firefly.social profile link opens inside a post or a chat reply. Not the feed card above.',
                    render: <ProfileHoverDemo />,
                    usage: `import { ENTITY_HOVER_CARD_CLASS, EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { SocialProfileCard } from '@dimensiondev/ui/SocialProfileCard';

<EntityHoverCard content={<SocialProfileCard data={profile} className={cn(ENTITY_HOVER_CARD_CLASS, 'w-[300px]')} />}>
  <span>Stani</span>
</EntityHoverCard>`,
                },
                {
                    label: 'channel link preview',
                    description: 'The compact card a firefly.social channel link opens inside a post or a chat reply.',
                    render: <ChannelHoverDemo />,
                    usage: `import { ChannelClientCard } from '@dimensiondev/ui/ChannelClientCard';
import { ENTITY_HOVER_CARD_CLASS, EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';

<EntityHoverCard content={<ChannelClientCard data={channel} className={cn(ENTITY_HOVER_CARD_CLASS, 'w-[300px]')} />}>
  <span>Base</span>
</EntityHoverCard>`,
                },
                {
                    label: 'token',
                    description: 'Hover a cashtag. On the site this opens the token profile card.',
                    render: <TokenHoverDemo />,
                    usage: `import { ENTITY_HOVER_CARD_CLASS, EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { TokenCard } from '@dimensiondev/ui/TokenCard';

<EntityHoverCard content={<TokenCard target={target} data={token} className={cn(ENTITY_HOVER_CARD_CLASS, 'w-[320px]')} />}>
  <span>$ETH</span>
</EntityHoverCard>`,
                },
                {
                    label: 'user list',
                    description:
                        'Notification "N others" opens the remaining profiles. Each row can still open its own profile card.',
                    render: <UserListHoverDemo />,
                    usage: `import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';

<EntityHoverCard maxWidth={350} content={<UserList users={rest} />}>
  <span>{rest.length} others</span>
</EntityHoverCard>`,
                },
                {
                    label: 'token security',
                    description:
                        'Hover a risk mark to open the security notes. A badge inside another card can stay non-interactive.',
                    render: <TokenSecurityHoverDemo />,
                    usage: `import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';

<EntityHoverCard className="!max-w-none" content={<RiskCard level={level} security={security} messages={messages} />}>
  <AlertIcon />
</EntityHoverCard>`,
                },
                {
                    label: 'ens',
                    description: 'Hover a wallet name icon to open the list of ENS names.',
                    render: <EnsListHoverDemo />,
                    usage: `import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';

<EntityHoverCard maxWidth={304} content={<EnsList names={names} />}>
  <EnsIcon />
</EntityHoverCard>`,
                },
                {
                    label: 'perps market',
                    description: 'Hover a perps market icon to open its description.',
                    render: <PerpsMarketHoverDemo />,
                    usage: `import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';

<EntityHoverCard maxWidth={360} content={<MarketDescription name={name} description={description} />}>
  <MarketIcon />
</EntityHoverCard>`,
                },
                {
                    label: 'compose error',
                    description:
                        'Hover Retry when a multi-post send failed. It lists which platform failed on which post.',
                    render: <ComposeErrorHoverDemo />,
                    usage: `import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';

<EntityHoverCard disabled={!hasError} content={<SendErrors posts={posts} />}>
  <button type="button">Retry</button>
</EntityHoverCard>`,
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
            description:
                'Live @dimensiondev/ui/MenuGroup — the dropdown panel. Default spacing for action menus of MenuButton rows; dense for lists of MenuListItem rows. Rules: /ui/overlays/menu-group#guidelines.',
            examples: [
                {
                    render: (
                        <Menu>
                            {/* Use false, not undefined — RSC strips undefined, so MenuGroup's default anchor would portal outside the preview. */}
                            <MenuGroup static anchor={false} portal={false}>
                                <MenuItem>
                                    <div className="flex cursor-pointer items-center gap-2 px-4 py-2 hover:bg-lightBg">
                                        <EditSquareIcon className="size-4" />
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
                                        <DeleteIcon className="size-4" />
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
        <DeleteIcon className="size-4" />
        <span>Delete</span>
      </div>
    </MenuItem>
  </MenuGroup>
</Menu>`,
                },
            ],
        },
        {
            slug: 'menu-list-item',
            title: 'Menu List Item',
            description:
                'Live @dimensiondev/ui/MenuListItem — a MenuGroup row with an icon, a bold title, an optional secondary line and a trailing action. Pair it with <MenuGroup dense> for a gapless, compact list. Rules: /ui/overlays/menu-group#guidelines.',
            examples: [
                {
                    render: <MenuListItemDemo />,
                    usage: `import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { MenuItem } from '@headlessui/react';

<MenuGroup dense>
  <MenuItem>
    <MenuListItem
      icon={<ChainIcon chainId={1} size={16} />}
      title="Ethereum"
      description="0x4f2b...ed87"
      trailing={<CopyTextButton text={address} onClick={(e) => e.stopPropagation()} />}
      onClick={onSelect}
    />
  </MenuItem>
</MenuGroup>`,
                },
            ],
        },
        {
            slug: 'more-action-menu',
            title: 'More Action Menu',
            description:
                'Live @dimensiondev/ui/MoreActionMenu — Headless UI Menu wrapper with the standard trigger scale and panel transition; on narrow viewports the panel opens in a BottomSheet (opt out with mobilePresentation="menu"). apps/web still wraps this to inject login-modal and hacked-wallet gating.',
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
    ],
};
