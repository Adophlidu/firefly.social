import '@dimensiondev/ui/Tooltip.css';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { HackedButton } from '@dimensiondev/ui/HackedButton';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { PerpsFavoriteButton } from '@dimensiondev/ui/PerpsFavoriteButton';
import { RestrictedRegionButton } from '@dimensiondev/ui/RestrictedRegionButton';
import { TwitterFollowButton } from '@dimensiondev/ui/TwitterFollowButton';

import type { CatalogCategory } from '#/catalog/types.js';
import { ComposerToolButtonDemo } from '#/components/catalog/ComposerToolButtonDemo.js';
import { CopyTextButtonDemo } from '#/components/catalog/CopyTextButtonDemo.js';
import { IconButtonDemo } from '#/components/catalog/IconButtonDemo.js';
import { CloseIcon } from '#/components/catalog/real-icons.js';
import { RemoveButtonDemo } from '#/components/catalog/RemoveButtonDemo.js';
import { ShareButtonWithAnimationDemo } from '#/components/catalog/ShareButtonWithAnimationDemo.js';
import { SportLineSelectorDemo } from '#/components/catalog/SportLineSelectorDemo.js';
import { Swatch } from '#/components/catalog/Swatch.js';
import { ToggleJoinButtonDemo } from '#/components/catalog/ToggleJoinButtonDemo.js';
import { ToggleMutedButtonDemo } from '#/components/catalog/ToggleMutedButtonDemo.js';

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
        {
            slug: 'icon-button',
            title: 'Icon Button',
            description: 'Live @dimensiondev/ui/IconButton — wraps an icon in a hoverable, tooltip-carrying button.',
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
        {
            slug: 'clickable-button',
            title: 'Clickable Button',
            description:
                'Live @dimensiondev/ui/ClickableButton — bare button primitive other buttons are built on top of.',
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
        {
            slug: 'copy-text-button',
            title: 'Copy Text Button',
            description:
                'Live @dimensiondev/ui/CopyTextButton — click to copy; toggles from the copy icon to a check icon for 1.5s.',
            render: (
                <Swatch label="default">
                    <CopyTextButtonDemo />
                </Swatch>
            ),
            usage: `import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';

<CopyTextButton text="0x1234...abcd" copyTooltip="Copy" copiedTooltip="Copied" />`,
        },
        {
            slug: 'remove-button',
            title: 'Remove Button',
            description:
                'Live @dimensiondev/ui/RemoveButton — an IconButton wrapped in a circular bg-gray-500 chip, shown on hover over removable items.',
            render: (
                <Swatch label="default">
                    <RemoveButtonDemo />
                </Swatch>
            ),
            usage: `import { RemoveButton } from '@dimensiondev/ui/RemoveButton';

<RemoveButton tooltip="Remove" onClick={onRemove} />`,
        },
        {
            slug: 'hacked-button',
            title: 'Hacked Button',
            description:
                'Live @dimensiondev/ui/HackedButton — a fixed disabled danger-styled ClickableButton shown on flagged/hacked profiles. children is a required prop (no default text baked in); apps/web wraps this with the lingui-translated label.',
            render: <HackedButton>Hack / Phish</HackedButton>,
            usage: `import { HackedButton } from '@dimensiondev/ui/HackedButton';

<HackedButton>Hack / Phish</HackedButton>`,
        },
        {
            slug: 'restricted-region-button',
            title: 'Restricted Region Button',
            description:
                'Live @dimensiondev/ui/RestrictedRegionButton — a disabled ClickableButton with a Tooltip explaining why. tooltipContent/children are required props; apps/web wraps this with the lingui-translated copy.',
            render: (
                <RestrictedRegionButton tooltipContent="This feature is currently unavailable in your region.">
                    Restricted Region
                </RestrictedRegionButton>
            ),
            usage: `import { RestrictedRegionButton } from '@dimensiondev/ui/RestrictedRegionButton';

<RestrictedRegionButton tooltipContent="This feature is currently unavailable in your region.">
  Restricted Region
</RestrictedRegionButton>`,
        },
        {
            slug: 'perps-favorite-button',
            title: 'Perps Favorite Button',
            description:
                'Live @dimensiondev/ui/PerpsFavoriteButton — a star toggle used to favorite a perps market. label is a required aria-label prop.',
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
        {
            slug: 'share-button-with-animation',
            title: 'Share Button With Animation',
            description:
                'Live @dimensiondev/ui/ShareButtonWithAnimation — the paper-airplane icon in the post action bar; animates via ShareButtonWithAnimationContext when the parent row is hovered. Hover the box below.',
            render: <ShareButtonWithAnimationDemo />,
            usage: `import { ShareButtonWithAnimation, ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';

<ShareButtonWithAnimationContext value={isHovered}>
  <ShareButtonWithAnimation />
</ShareButtonWithAnimationContext>`,
        },
        {
            slug: 'menu-button',
            title: 'Menu Button',
            description:
                'Live @dimensiondev/ui/MenuButton — a plain HTMLProps<HTMLButtonElement> row item, used inside MenuGroup dropdowns for actions like report/mute/copy-link.',
            render: (
                <div className="w-48 rounded-lg border border-line">
                    <MenuButton className="w-full gap-2">
                        <CloseIcon className="size-4" />
                        <span>Menu item</span>
                    </MenuButton>
                    <MenuButton className="w-full gap-2" disabled>
                        <CloseIcon className="size-4" />
                        <span>Disabled item</span>
                    </MenuButton>
                </div>
            ),
            usage: `import { MenuButton } from '@dimensiondev/ui/MenuButton';

<MenuButton onClick={onReport}>
  <FlagIcon className="size-4" />
  <span>Report</span>
</MenuButton>`,
        },
        {
            slug: 'composer-tool-button',
            title: 'Composer Tool Button',
            description:
                'Live @dimensiondev/ui/ComposerToolButton — a single DM composer toolbar entry (media, GIF, and future input actions).',
            render: <ComposerToolButtonDemo />,
            usage: `import { ComposerToolButton } from '@dimensiondev/ui/ComposerToolButton';

<ComposerToolButton icon={<GalleryIcon className="size-5" />} label="Attach media" onClick={openMediaPicker} />`,
        },
        {
            slug: 'toggle-join-button',
            title: 'Toggle Join Button',
            description:
                'Live @dimensiondev/ui/ToggleJoinButton — a follow/join toggle that shows a "leave" label on hover once joined. join/joined/leave/pendingLabel are required ReactNode props; apps/web supplies the lingui-translated, per-source text (Join/Add/Follow, etc). Click to toggle, hover while joined to see the leave state.',
            render: <ToggleJoinButtonDemo />,
            usage: `import { ToggleJoinButton } from '@dimensiondev/ui/ToggleJoinButton';
import { Trans } from '@lingui/react/macro';

<ToggleJoinButton
  joined={isJoined}
  pending={isPending}
  joinLabel={<Trans>Follow</Trans>}
  joinedLabel={<Trans>Following</Trans>}
  leaveLabel={<Trans>Unfollow</Trans>}
  pendingLabel={<Trans>Pending</Trans>}
  onClick={toggleJoin}
/>`,
        },
        {
            slug: 'twitter-follow-button',
            title: 'Twitter Follow Button',
            description:
                'Live @dimensiondev/ui/TwitterFollowButton — shows a fixed "Blocked" or "Pending" state for X/Twitter profiles you cannot normally follow-toggle. Renders null unless isBlocked or isPending. blockedLabel/pendingLabel are required ReactNode props.',
            render: (
                <>
                    <Swatch label="blocked">
                        <TwitterFollowButton isBlocked blockedLabel="Blocked" pendingLabel="Pending" />
                    </Swatch>
                    <Swatch label="pending">
                        <TwitterFollowButton isPending blockedLabel="Blocked" pendingLabel="Pending" />
                    </Swatch>
                </>
            ),
            usage: `import { TwitterFollowButton } from '@dimensiondev/ui/TwitterFollowButton';
import { Trans } from '@lingui/react/macro';

<TwitterFollowButton
  isBlocked={profile.viewerContext?.fullBlocking}
  isPending={profile.viewerContext?.followPending}
  blockedLabel={<Trans>Blocked</Trans>}
  pendingLabel={<Trans>Pending</Trans>}
/>`,
        },
        {
            slug: 'toggle-muted-button',
            title: 'Toggle Muted Button',
            description:
                'Live @dimensiondev/ui/ToggleMutedButton — a mute/unmute toggle that shows an "unmute" label on hover once muted. mute/muting/unmute/unmuting/mutedLabel are all required ReactNode props. Click to toggle, hover while muted to see the unmute state.',
            render: <ToggleMutedButtonDemo />,
            usage: `import { ToggleMutedButton } from '@dimensiondev/ui/ToggleMutedButton';
import { Trans } from '@lingui/react/macro';

<ToggleMutedButton
  isMuted={isMuted}
  loading={loading}
  muteLabel={<Trans>Mute</Trans>}
  mutingLabel={<Trans>Muting...</Trans>}
  unmuteLabel={<Trans>Unmute</Trans>}
  unmutingLabel={<Trans>Unmuting...</Trans>}
  mutedLabel={<Trans>Muted</Trans>}
  onClick={toggleMuted}
/>`,
        },
        {
            slug: 'sport-line-selector',
            title: 'Sport Line Selector',
            description:
                'Live @dimensiondev/ui/SportLineSelector — a row of toggle chips for picking a spread/total line (e.g. "-2.5" / "+2.5"). Renders nothing for a single-line market. Click a chip to select it.',
            render: <SportLineSelectorDemo />,
            usage: `import { SportLineSelector } from '@dimensiondev/ui/SportLineSelector';

<SportLineSelector lines={availableLines} selectedLine={selectedLine} onSelect={setSelectedLine} />`,
        },
    ],
};
