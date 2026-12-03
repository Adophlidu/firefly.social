import '@dimensiondev/ui/Tooltip.css';

import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { FlagIcon } from '@dimensiondev/icons/FlagIcon';
import { LinkIcon } from '@dimensiondev/icons/LinkIcon';
import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { actionButtonClassName } from '@dimensiondev/ui/actionButtonClassName';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Menu, MenuItem } from '@headlessui/react';

import type { CatalogCategory } from '#/catalog/types.js';
import { ClickableAreaDemo } from '#/components/catalog/foundation/buttons/ClickableAreaDemo.js';
import { CopyTextButtonDemo } from '#/components/catalog/foundation/buttons/CopyTextButtonDemo.js';
import { IconButtonDemo } from '#/components/catalog/foundation/buttons/IconButtonDemo.js';
import { IconButtonPresetsDemo } from '#/components/catalog/foundation/buttons/IconButtonPresetsDemo.js';
import { RemoveButtonDemo } from '#/components/catalog/foundation/buttons/RemoveButtonDemo.js';
import { ShareButtonWithAnimationDemo } from '#/components/catalog/foundation/buttons/ShareButtonWithAnimationDemo.js';
import { ToggleButtonDemo } from '#/components/catalog/foundation/buttons/ToggleButtonDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';
import { Link } from '#/esm/Link.js';

export const buttonsCategory: CatalogCategory = {
    slug: 'buttons',
    section: 'foundation',
    label: 'Buttons & Actions',
    description: 'Buttons, toggles, clickable areas, and copy/remove actions.',
    entries: [
        {
            slug: 'action-button',
            title: 'Action Button',
            description:
                'Live @dimensiondev/ui/ActionButton — every text button that commits an action: modal and sheet footers, form submits, empty-state CTAs. Rules: /ui/guidelines/button.',
            examples: [
                {
                    label: 'Variants',
                    render: (
                        <div className="flex w-full max-w-sm flex-col gap-3">
                            <Swatch label="primary" className="w-full">
                                <ActionButton variant="primary">Continue</ActionButton>
                            </Swatch>
                            <Swatch label="secondary" className="w-full">
                                <ActionButton variant="secondary">Cancel</ActionButton>
                            </Swatch>
                            <Swatch label="danger" className="w-full">
                                <ActionButton variant="danger">Delete</ActionButton>
                            </Swatch>
                            <Swatch label="success" className="w-full">
                                <ActionButton variant="success">Buy Yes</ActionButton>
                            </Swatch>
                            <Swatch label="successSoft" className="w-full">
                                <ActionButton variant="successSoft">Buy Yes</ActionButton>
                            </Swatch>
                            <Swatch label="dangerSoft" className="w-full">
                                <ActionButton variant="dangerSoft">Buy No</ActionButton>
                            </Swatch>
                            <Swatch label="team color" className="w-full">
                                <ActionButton color="#E74C3C">LAL 62¢</ActionButton>
                            </Swatch>
                            <Swatch label="soft (team tint)" className="w-full">
                                <ActionButton variant="soft" color="#E74C3C" size="sm" className="min-w-0 flex-1">
                                    LAL 62¢
                                </ActionButton>
                            </Swatch>
                            <Swatch label="draw / neutral" className="w-full">
                                <div className="flex w-full gap-2">
                                    <ActionButton variant="draw" size="sm" className="min-w-0 flex-1">
                                        Draw
                                    </ActionButton>
                                    <ActionButton variant="neutral" size="sm" className="min-w-0 flex-1">
                                        Neutral
                                    </ActionButton>
                                </div>
                            </Swatch>
                            <Swatch label="disabled" className="w-full">
                                <ActionButton variant="primary" disabled>
                                    Continue
                                </ActionButton>
                            </Swatch>
                            <Swatch label="loading" className="w-full">
                                <ActionButton variant="primary" loading>
                                    Submitting
                                </ActionButton>
                            </Swatch>
                            <Swatch label="pair" className="w-full">
                                <div className="flex w-full gap-2">
                                    <ActionButton variant="secondary">Cancel</ActionButton>
                                    <ActionButton>Confirm</ActionButton>
                                </div>
                            </Swatch>
                        </div>
                    ),
                    usage: `import { ActionButton } from '@dimensiondev/ui/ActionButton';

<ActionButton variant="primary">Continue</ActionButton>
<ActionButton variant="secondary">Cancel</ActionButton>
<ActionButton variant="danger">Delete</ActionButton>
<ActionButton variant="success">Buy Yes</ActionButton>
<ActionButton variant="successSoft">Buy Yes</ActionButton>
<ActionButton variant="dangerSoft">Buy No</ActionButton>
<ActionButton color="#E74C3C">LAL 62¢</ActionButton>
<ActionButton variant="soft" color="#E74C3C">LAL 62¢</ActionButton>
<ActionButton variant="draw">Draw</ActionButton>
<ActionButton disabled>Continue</ActionButton>
<ActionButton loading>Submitting</ActionButton>

<div className="flex gap-2">
  <ActionButton variant="secondary">Cancel</ActionButton>
  <ActionButton>Confirm</ActionButton>
</div>`,
                },
                {
                    label: 'Sizes',
                    description:
                        'md 40px (default) for modals, forms and cards; lg 48px for bottom sheets and drawers; sm 32px for an inline action in a header or status row; buy 36px bold for prediction buy chips.',
                    render: (
                        <div className="flex w-full max-w-sm flex-col gap-3">
                            <Swatch label="sm" className="w-full">
                                <div className="flex gap-2">
                                    <ActionButton size="sm">Deposit</ActionButton>
                                    <ActionButton variant="danger" size="sm">
                                        Hack / Phish
                                    </ActionButton>
                                    <ActionButton variant="secondary" size="sm">
                                        Pending
                                    </ActionButton>
                                </div>
                            </Swatch>
                            <Swatch label="buy" className="w-full">
                                <div className="flex gap-2">
                                    <ActionButton variant="successSoft" size="buy">
                                        Buy Yes
                                    </ActionButton>
                                    <ActionButton variant="dangerSoft" size="buy">
                                        Buy No
                                    </ActionButton>
                                </div>
                            </Swatch>
                            <Swatch label="md (default)" className="w-full">
                                <ActionButton>Continue</ActionButton>
                            </Swatch>
                            <Swatch label="lg" className="w-full">
                                <ActionButton size="lg">Confirm</ActionButton>
                            </Swatch>
                        </div>
                    ),
                    usage: `<ActionButton size="sm">Deposit</ActionButton>
<ActionButton size="buy" variant="successSoft">Buy Yes</ActionButton>
<ActionButton>Continue</ActionButton>
<ActionButton size="lg">Confirm</ActionButton>`,
                },
                {
                    label: 'As a link',
                    description:
                        'A navigation that should look like an ActionButton stays a link: put actionButtonClassName on the Link instead of wrapping a button in it.',
                    render: (
                        <div className="flex w-full max-w-sm flex-col gap-3">
                            <Link href="/guidelines/button" className={actionButtonClassName()}>
                                Read the button guidelines
                            </Link>
                            <Link href="/guidelines/button" className={actionButtonClassName({ variant: 'secondary' })}>
                                Secondary link
                            </Link>
                        </div>
                    ),
                    usage: `import { actionButtonClassName } from '@dimensiondev/ui/actionButtonClassName';

<Link href="/settings" className={actionButtonClassName()}>Open settings</Link>
<Link href="/settings" className={actionButtonClassName({ variant: 'secondary', size: 'sm' })}>Settings</Link>`,
                },
            ],
        },
        {
            slug: 'icon-button',
            title: 'Icon Button',
            description:
                'Live @dimensiondev/ui/IconButton — a Firefly icon in a button with a required label (tooltip and accessible name), a hover background, and a fixed size scale. Rules: /ui/guidelines/icon-button.',
            examples: [
                {
                    label: 'Sizes',
                    description:
                        'sm 28px box with a 16px glyph, md 32 / 20 (default), lg 36 / 24. Hover each to see the background and tooltip.',
                    render: (
                        <>
                            <Swatch label="sm">
                                <IconButtonDemo variant="square" size="sm" />
                            </Swatch>
                            <Swatch label="md (default)">
                                <IconButtonDemo variant="square" size="md" />
                            </Swatch>
                            <Swatch label="lg">
                                <IconButtonDemo variant="square" size="lg" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';

<IconButton icon={MoreIcon} label={t\`More\`} size="sm" />
<IconButton icon={MoreIcon} label={t\`More\`} />
<IconButton icon={MoreIcon} label={t\`More\`} size="lg" />`,
                },
                {
                    label: 'Shapes and states',
                    description:
                        'Rounded square by default; shape="circle" where the surface is round. loading swaps the glyph for a spinner of the same size.',
                    render: (
                        <>
                            <Swatch label="circle">
                                <IconButtonDemo variant="circle" />
                            </Swatch>
                            <Swatch label="disabled">
                                <IconButtonDemo variant="disabled" />
                            </Swatch>
                            <Swatch label="loading">
                                <IconButtonDemo variant="loading" />
                            </Swatch>
                        </>
                    ),
                    usage: `<IconButton icon={PlayIcon} label={t\`Play\`} shape="circle" />
<IconButton icon={CloseIcon} label={t\`Close\`} disabled />
<IconButton icon={MoreIcon} label={t\`More\`} loading />`,
                },
                {
                    label: 'Presets',
                    description:
                        'CloseButton, BackButton, and ClearButton — IconButton with a built-in icon and label. Close and back default to lg for modal title bars; label overrides the tooltip. Any other icon goes straight into IconButton.',
                    render: (
                        <>
                            <Swatch label="close">
                                <IconButtonPresetsDemo variant="close" />
                            </Swatch>
                            <Swatch label="back">
                                <IconButtonPresetsDemo variant="back" />
                            </Swatch>
                            <Swatch label="clear">
                                <IconButtonPresetsDemo variant="clear" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { BackButton } from '@dimensiondev/ui/BackButton';
import { ClearButton } from '@dimensiondev/ui/ClearButton';

<CloseButton onClick={onClose} />
<BackButton onClick={onBack} />
<ClearButton onClick={onClear} />`,
                },
            ],
        },
        {
            slug: 'clickable-button',
            title: 'Clickable Button',
            description:
                'Live @dimensiondev/ui/ClickableButton — bare button primitive other buttons are built on top of.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="default">
                                <ClickableButton className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium">
                                    Action
                                </ClickableButton>
                            </Swatch>
                            <Swatch label="loading">
                                <ClickableButton
                                    loading
                                    className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                                >
                                    Action
                                </ClickableButton>
                            </Swatch>
                            <Swatch label="disabled">
                                <ClickableButton
                                    disabled
                                    className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                                >
                                    Action
                                </ClickableButton>
                            </Swatch>
                        </>
                    ),
                    usage: `import { ClickableButton } from '@dimensiondev/ui/ClickableButton';

<ClickableButton className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium">
  Action
</ClickableButton>
<ClickableButton loading className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium">
  Action
</ClickableButton>
<ClickableButton disabled className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium">
  Action
</ClickableButton>`,
                },
            ],
        },
        {
            slug: 'clickable-area',
            title: 'Clickable Area',
            description:
                'Live @dimensiondev/ui/ClickableArea — a clickable wrapper that calls preventDefault and stopPropagation so nested clicks do not fire the parent.',
            examples: [
                {
                    render: (
                        <Swatch label="nested (inner does not fire parent)" className="w-full max-w-sm">
                            <ClickableAreaDemo />
                        </Swatch>
                    ),
                    usage: `import { ClickableArea } from '@dimensiondev/ui/ClickableArea';

<div onClick={onParentClick}>
  <ClickableArea onClick={onInnerClick}>Inner</ClickableArea>
</div>`,
                },
            ],
        },
        {
            slug: 'copy-text-button',
            title: 'Copy Text Button',
            description:
                'Live @dimensiondev/ui/CopyTextButton — click to copy; toggles from the copy icon to a check icon for 1.5s.',
            examples: [
                {
                    render: (
                        <Swatch label="default">
                            <CopyTextButtonDemo />
                        </Swatch>
                    ),
                    usage: `import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';

<CopyTextButton text="0x1234...abcd" />`,
                },
            ],
        },
        {
            slug: 'remove-button',
            title: 'Remove Button',
            description:
                'Live @dimensiondev/ui/RemoveButton — an IconButton wrapped in a circular bg-gray-500 chip, shown on hover over removable items.',
            examples: [
                {
                    render: (
                        <Swatch label="default">
                            <RemoveButtonDemo />
                        </Swatch>
                    ),
                    usage: `import { RemoveButton } from '@dimensiondev/ui/RemoveButton';

<RemoveButton onClick={onRemove} />`,
                },
            ],
        },
        {
            slug: 'share-button-with-animation',
            title: 'Share Button With Animation',
            description:
                'Live @dimensiondev/ui/ShareButtonWithAnimation — the paper-airplane icon in the post action bar; animates via ShareButtonWithAnimationContext when the parent row is hovered. Hover the box below.',
            examples: [
                {
                    render: <ShareButtonWithAnimationDemo />,
                    usage: `import { ShareButtonWithAnimation, ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';

<ShareButtonWithAnimationContext.Provider value={isHovered}>
  <ShareButtonWithAnimation />
</ShareButtonWithAnimationContext.Provider>`,
                },
            ],
        },
        {
            slug: 'menu-button',
            title: 'Menu Button',
            description:
                'Live @dimensiondev/ui/MenuButton — a plain HTMLProps<HTMLButtonElement> row item, used inside MenuGroup dropdowns for actions like report/mute/copy-link.',
            examples: [
                {
                    render: (
                        <Menu>
                            {/* Use false, not undefined — RSC strips undefined, so MenuGroup's default anchor would portal outside the preview. */}
                            <MenuGroup static anchor={false} portal={false} className="w-56">
                                <MenuItem>
                                    <MenuButton className="w-full gap-2">
                                        <FlagIcon className="size-4" />
                                        <span>Report @alice</span>
                                    </MenuButton>
                                </MenuItem>
                                <MenuItem>
                                    <MenuButton className="w-full gap-2">
                                        <VolumeOffIcon className="size-4" />
                                        <span>Mute @alice</span>
                                    </MenuButton>
                                </MenuItem>
                                <MenuItem>
                                    <MenuButton className="w-full gap-2">
                                        <LinkIcon className="size-4" />
                                        <span>Copy link</span>
                                    </MenuButton>
                                </MenuItem>
                                <MenuItem>
                                    <MenuButton className="w-full gap-2 text-danger">
                                        <DeleteIcon className="size-4" />
                                        <span>Delete post</span>
                                    </MenuButton>
                                </MenuItem>
                                <MenuItem disabled>
                                    <MenuButton className="w-full gap-2" disabled>
                                        <FlagIcon className="size-4" />
                                        <span>Report (disabled)</span>
                                    </MenuButton>
                                </MenuItem>
                            </MenuGroup>
                        </Menu>
                    ),
                    usage: `import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Menu, MenuItem } from '@headlessui/react';

<MenuGroup>
  <MenuItem>
    <MenuButton onClick={onReport}>
      <FlagIcon className="size-4" />
      <span>Report @alice</span>
    </MenuButton>
  </MenuItem>
  <MenuItem>
    <MenuButton onClick={onMute}>
      <MuteIcon className="size-4" />
      <span>Mute @alice</span>
    </MenuButton>
  </MenuItem>
  <MenuItem>
    <MenuButton onClick={onCopyLink}>
      <LinkIcon className="size-4" />
      <span>Copy link</span>
    </MenuButton>
  </MenuItem>
  <MenuItem>
    <MenuButton onClick={onDelete} className="text-danger">
      <DeleteIcon className="size-4" />
      <span>Delete post</span>
    </MenuButton>
  </MenuItem>
</MenuGroup>`,
                },
            ],
        },
        {
            slug: 'toggle-button',
            title: 'Toggle Button',
            description:
                'Live @dimensiondev/ui/ToggleButton — an on/off button whose hoverLabel replaces the label while active, so hovering "Following" reads "Unfollow". tone="main" for follow/join, tone="danger" for mute/block; the caller supplies the wording. Click to toggle, then hover.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="main">
                                <ToggleButtonDemo tone="main" />
                            </Swatch>
                            <Swatch label="danger">
                                <ToggleButtonDemo tone="danger" />
                            </Swatch>
                            <Swatch label="danger icon">
                                <ToggleButtonDemo tone="danger" variant="icon" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { ToggleButton } from '@dimensiondev/ui/ToggleButton';

<ToggleButton active={isFollowing} loading={loading} hoverLabel={<Trans>Unfollow</Trans>} onClick={toggle}>
  {isFollowing ? <Trans>Following</Trans> : <Trans>Follow</Trans>}
</ToggleButton>
<ToggleButton active={isMuted} tone="danger" hoverLabel={<Trans>Unmute</Trans>} onClick={toggle}>
  {isMuted ? <Trans>Muted</Trans> : <Trans>Mute</Trans>}
</ToggleButton>`,
                },
            ],
        },
    ],
};
