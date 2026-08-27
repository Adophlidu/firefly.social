import '@dimensiondev/ui/Tooltip.css';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { HackedButton } from '@dimensiondev/ui/HackedButton';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { PerpsFavoriteButton } from '@dimensiondev/ui/PerpsFavoriteButton';
import { RestrictedRegionButton } from '@dimensiondev/ui/RestrictedRegionButton';
import { TwitterFollowButton } from '@dimensiondev/ui/TwitterFollowButton';
import { FlagIcon, LinkIcon, SpeakerXMarkIcon, TrashIcon } from '@heroicons/react/24/outline';

import type { CatalogCategory } from '#/catalog/types.js';
import { ClickableAreaDemo } from '#/components/catalog/buttons/ClickableAreaDemo.js';
import { ComposerToolButtonDemo } from '#/components/catalog/buttons/ComposerToolButtonDemo.js';
import { CopyTextButtonDemo } from '#/components/catalog/buttons/CopyTextButtonDemo.js';
import { IconButtonDemo } from '#/components/catalog/buttons/IconButtonDemo.js';
import { IconButtonPresetsDemo } from '#/components/catalog/buttons/IconButtonPresetsDemo.js';
import { MessageActionsDemo } from '#/components/catalog/buttons/MessageActionsDemo.js';
import { RemoveButtonDemo } from '#/components/catalog/buttons/RemoveButtonDemo.js';
import { ShareButtonWithAnimationDemo } from '#/components/catalog/buttons/ShareButtonWithAnimationDemo.js';
import { ToggleJoinButtonDemo } from '#/components/catalog/buttons/ToggleJoinButtonDemo.js';
import { ToggleMutedButtonDemo } from '#/components/catalog/buttons/ToggleMutedButtonDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const buttonsCategory: CatalogCategory = {
    slug: 'buttons',
    label: 'Buttons & Actions',
    description: 'Buttons, clickable areas, and copy/remove actions.',
    entries: [
        {
            slug: 'action-button',
            title: 'Action Button',
            description:
                'Live @dimensiondev/ui/ActionButton — full-width buttons used for primary flows and confirmations.',
            examples: [
                {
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
                            <Swatch label="disabled" className="w-full">
                                <ActionButton variant="primary" disabled>
                                    Continue
                                </ActionButton>
                            </Swatch>
                        </div>
                    ),
                    usage: `import { ActionButton } from '@dimensiondev/ui/ActionButton';

<ActionButton variant="primary">Continue</ActionButton>
<ActionButton variant="secondary">Cancel</ActionButton>
<ActionButton variant="danger">Delete</ActionButton>
<ActionButton variant="primary" disabled>
  Continue
</ActionButton>`,
                },
            ],
        },
        {
            slug: 'icon-button',
            title: 'Icon Button',
            description: 'Live @dimensiondev/ui/IconButton — wraps an icon in a hoverable, tooltip-carrying button.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="default">
                                <IconButtonDemo variant="close" />
                            </Swatch>
                            <Swatch label="back">
                                <IconButtonDemo variant="back" />
                            </Swatch>
                            <Swatch label="disabled">
                                <IconButtonDemo variant="disabled" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { IconButton } from '@dimensiondev/ui/IconButton';

<IconButton tooltip="Close" aria-label="Close">
  <CloseIcon className="size-6 text-main" />
</IconButton>`,
                },
            ],
        },
        {
            slug: 'icon-button-presets',
            title: 'Icon Button Presets',
            description:
                'Live CloseButton, BackButton, ClearButton, DraftButton, and UndoButton — IconButton presets with built-in icons and <Trans> tooltips.',
            examples: [
                {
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
                            <Swatch label="draft">
                                <IconButtonPresetsDemo variant="draft" />
                            </Swatch>
                            <Swatch label="undo">
                                <IconButtonPresetsDemo variant="undo" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { BackButton } from '@dimensiondev/ui/BackButton';
import { ClearButton } from '@dimensiondev/ui/ClearButton';
import { DraftButton } from '@dimensiondev/ui/DraftButton';
import { UndoButton } from '@dimensiondev/ui/UndoButton';

<CloseButton onClick={onClose} />
<BackButton onClick={onBack} />
<ClearButton onClick={onClear} />
<DraftButton onClick={onDraft} />
<UndoButton onClick={onUndo} />`,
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
                                <ClickableButton className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
                                    Action
                                </ClickableButton>
                            </Swatch>
                            <Swatch label="loading">
                                <ClickableButton
                                    loading
                                    className="rounded-lg border border-line px-4 py-2 text-sm font-medium"
                                >
                                    Action
                                </ClickableButton>
                            </Swatch>
                            <Swatch label="disabled">
                                <ClickableButton
                                    disabled
                                    className="rounded-lg border border-line px-4 py-2 text-sm font-medium"
                                >
                                    Action
                                </ClickableButton>
                            </Swatch>
                        </>
                    ),
                    usage: `import { ClickableButton } from '@dimensiondev/ui/ClickableButton';

<ClickableButton className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
  Action
</ClickableButton>
<ClickableButton loading className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
  Action
</ClickableButton>
<ClickableButton disabled className="rounded-lg border border-line px-4 py-2 text-sm font-medium">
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
            slug: 'message-actions',
            title: 'Message Actions',
            description:
                'Live @dimensiondev/ui/MessageActions — icon-button row under a settled chat message; copy toggles to a check icon for 1s. copyLabel and copiedLabel are required. Reload (when provided) is first, then copy, then share.',
            examples: [
                {
                    render: (
                        <Swatch label="default">
                            <MessageActionsDemo />
                        </Swatch>
                    ),
                    usage: `import { MessageActions } from '@dimensiondev/ui/MessageActions';

<MessageActions
    text={messageText}
    copyLabel="Copy"
    copiedLabel="Copied"
    shareLabel="Share"
    reloadLabel="Reload"
    onReload={onReload}
    onShare={onShare}
/>`,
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
            slug: 'hacked-button',
            title: 'Hacked Button',
            description:
                'Live @dimensiondev/ui/HackedButton — a fixed disabled danger-styled ClickableButton shown on flagged/hacked profiles. Label ("Hack / Phish") is built in via <Trans>.',
            examples: [
                {
                    render: <HackedButton />,
                    usage: `import { HackedButton } from '@dimensiondev/ui/HackedButton';

<HackedButton />`,
                },
            ],
        },
        {
            slug: 'restricted-region-button',
            title: 'Restricted Region Button',
            description:
                'Live @dimensiondev/ui/RestrictedRegionButton — a disabled ClickableButton with a Tooltip explaining why. Copy is built in via <Trans>.',
            examples: [
                {
                    render: <RestrictedRegionButton />,
                    usage: `import { RestrictedRegionButton } from '@dimensiondev/ui/RestrictedRegionButton';

<RestrictedRegionButton />`,
                },
            ],
        },
        {
            slug: 'perps-favorite-button',
            title: 'Perps Favorite Button',
            description:
                'Live @dimensiondev/ui/PerpsFavoriteButton — a star toggle used to favorite a perps market. label is a required aria-label prop.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="favorited">
                                <PerpsFavoriteButton favorite label="Remove from favorites" className="size-5" />
                            </Swatch>
                            <Swatch label="not favorited">
                                <PerpsFavoriteButton favorite={false} label="Add to favorites" className="size-5" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { PerpsFavoriteButton } from '@dimensiondev/ui/PerpsFavoriteButton';

<PerpsFavoriteButton favorite={isFavorite} label="Toggle favorite" onClick={toggle} />`,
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
                        <div className="w-56 rounded-lg border border-line">
                            <MenuButton className="w-full gap-2">
                                <FlagIcon className="size-4" />
                                <span>Report @alice</span>
                            </MenuButton>
                            <MenuButton className="w-full gap-2">
                                <SpeakerXMarkIcon className="size-4" />
                                <span>Mute @alice</span>
                            </MenuButton>
                            <MenuButton className="w-full gap-2">
                                <LinkIcon className="size-4" />
                                <span>Copy link</span>
                            </MenuButton>
                            <MenuButton className="w-full gap-2 text-danger">
                                <TrashIcon className="size-4" />
                                <span>Delete post</span>
                            </MenuButton>
                            <MenuButton className="w-full gap-2" disabled>
                                <FlagIcon className="size-4" />
                                <span>Report (disabled)</span>
                            </MenuButton>
                        </div>
                    ),
                    usage: `import { MenuButton } from '@dimensiondev/ui/MenuButton';

<MenuButton onClick={onReport}>
  <FlagIcon className="size-4" />
  <span>Report @alice</span>
</MenuButton>
<MenuButton onClick={onMute}>
  <MuteIcon className="size-4" />
  <span>Mute @alice</span>
</MenuButton>
<MenuButton onClick={onCopyLink}>
  <LinkIcon className="size-4" />
  <span>Copy link</span>
</MenuButton>
<MenuButton onClick={onDelete} className="text-danger">
  <TrashIcon className="size-4" />
  <span>Delete post</span>
</MenuButton>`,
                },
            ],
        },
        {
            slug: 'composer-tool-button',
            title: 'Composer Tool Button',
            description:
                'Live @dimensiondev/ui/ComposerToolButton — a single DM composer toolbar entry (media, GIF, and future input actions).',
            examples: [
                {
                    render: <ComposerToolButtonDemo />,
                    usage: `import { ComposerToolButton } from '@dimensiondev/ui/ComposerToolButton';

<ComposerToolButton icon={<GalleryIcon className="size-5" />} label="Attach media" onClick={openMediaPicker} />`,
                },
            ],
        },
        {
            slug: 'toggle-join-button',
            title: 'Toggle Join Button',
            description:
                'Live @dimensiondev/ui/ToggleJoinButton — a follow/join toggle that shows a "leave" label on hover once joined. source controls the per-platform wording (Bsky: Add/Added/Remove, Lens: Join/Joined/Leave, everything else: Follow/Following/Unfollow), built in via <Trans>. Click to toggle, hover while joined to see the leave state.',
            examples: [
                {
                    render: <ToggleJoinButtonDemo />,
                    usage: `import { Source } from '@dimensiondev/enums';
import { ToggleJoinButton } from '@dimensiondev/ui/ToggleJoinButton';

<ToggleJoinButton joined={isJoined} pending={isPending} source={Source.Lens} onClick={toggleJoin} />`,
                },
            ],
        },
        {
            slug: 'twitter-follow-button',
            title: 'Twitter Follow Button',
            description:
                'Live @dimensiondev/ui/TwitterFollowButton — shows a fixed "Blocked" or "Pending" state (built in via <Trans>) for X/Twitter profiles you cannot normally follow-toggle. Renders null unless isBlocked or isPending.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="blocked">
                                <TwitterFollowButton isBlocked />
                            </Swatch>
                            <Swatch label="pending">
                                <TwitterFollowButton isPending />
                            </Swatch>
                        </>
                    ),
                    usage: `import { TwitterFollowButton } from '@dimensiondev/ui/TwitterFollowButton';

<TwitterFollowButton
  isBlocked={profile.viewerContext?.fullBlocking}
  isPending={profile.viewerContext?.followPending}
/>`,
                },
            ],
        },
        {
            slug: 'toggle-muted-button',
            title: 'Toggle Muted Button',
            description:
                'Live @dimensiondev/ui/ToggleMutedButton — a mute/unmute toggle that shows an "unmute" label on hover once muted, with all label text built in via <Trans>. Click to toggle, hover while muted to see the unmute state.',
            examples: [
                {
                    render: <ToggleMutedButtonDemo />,
                    usage: `import { ToggleMutedButton } from '@dimensiondev/ui/ToggleMutedButton';

<ToggleMutedButton isMuted={isMuted} loading={loading} onClick={toggleMuted} />`,
                },
            ],
        },
    ],
};
