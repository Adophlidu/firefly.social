'use client';

import EyeIcon from '@dimensiondev/assets/eye.svg';
import EyeSlashIcon from '@dimensiondev/assets/eye-slash.svg';
import FollowUserIcon from '@dimensiondev/assets/follow-user.svg';
import MoreIcon from '@dimensiondev/assets/more.svg';
import MuteIcon from '@dimensiondev/assets/mute.svg';
import PinnedIcon from '@dimensiondev/assets/pinned.svg';
import TrashIcon from '@dimensiondev/assets/trash.svg';
import UnmuteIcon from '@dimensiondev/assets/unmute.svg';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { formatDmHandle } from '#/components/DirectMessages/formatDmHandle.js';
import type { DirectMessageConversation } from '#/components/DirectMessages/types.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { Tips } from '#/components/Tips/index.js';
import { enqueueInfoMessage } from '#/helpers/enqueueMessage.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { useCurrentFireflyProfilesAll } from '#/hooks/useCurrentFireflyProfiles.js';
import type { TipsSuccessResult } from '#/modals/TipsModal/refs.js';
import type { FireflyIdentity } from '#/providers/types/Firefly.js';

interface ConversationMoreMenuProps {
    conversation: DirectMessageConversation;
    tipIdentity: FireflyIdentity;
    onTipSuccess: (result: TipsSuccessResult) => Promise<void>;
}

// Pin / follow / mute / hide / delete have no chat API yet; the menu matches the design and the
// pending items surface a notice instead of silently doing nothing.
function notifyNotAvailable() {
    enqueueInfoMessage(t`This action is not available yet.`);
}

export const ConversationMoreMenu = memo(function ConversationMoreMenu({
    conversation,
    tipIdentity,
    onTipSuccess,
}: ConversationMoreMenuProps) {
    const profiles = useCurrentFireflyProfilesAll();
    // Mirrors the guard inside Tips itself: an unguarded MenuItem would register a keyboard-focusable
    // menu entry whose rendered content is null.
    const shouldShowTips =
        envs.external.NEXT_PUBLIC_TIPS === STATUS.Enabled &&
        !profiles.some((profile) => isSameFireflyIdentity(profile.identity, tipIdentity));
    const displayHandle = formatDmHandle(conversation.handle) || conversation.name;

    return (
        <MoreActionMenu
            className="z-10"
            loginRequired={false}
            button={
                <Tooltip content={<Trans>More</Trans>} placement="bottom">
                    <MoreIcon width={24} height={24} className="text-main" />
                </Tooltip>
            }
        >
            {({ close }) => (
                <MenuGroup className="min-w-[200px]">
                    <MenuItem>
                        <MenuButton
                            onClick={() => {
                                notifyNotAvailable();
                                close();
                            }}
                        >
                            <PinnedIcon width={18} height={18} />
                            <span className="font-bold">
                                {conversation.isPinned ? <Trans>Unpin</Trans> : <Trans>Pin</Trans>}
                            </span>
                        </MenuButton>
                    </MenuItem>
                    <MenuItem>
                        <MenuButton
                            onClick={() => {
                                notifyNotAvailable();
                                close();
                            }}
                        >
                            <FollowUserIcon width={18} height={18} />
                            <span className="font-bold">
                                <Trans>Follow {displayHandle}</Trans>
                            </span>
                        </MenuButton>
                    </MenuItem>
                    <MenuItem>
                        <MenuButton
                            onClick={() => {
                                notifyNotAvailable();
                                close();
                            }}
                        >
                            {conversation.isMuted ? (
                                <UnmuteIcon width={18} height={18} />
                            ) : (
                                <MuteIcon width={18} height={18} />
                            )}
                            <span className="font-bold">
                                {conversation.isMuted ? (
                                    <Trans>Unmute {displayHandle}</Trans>
                                ) : (
                                    <Trans>Mute {displayHandle}</Trans>
                                )}
                            </span>
                        </MenuButton>
                    </MenuItem>
                    {shouldShowTips ? (
                        <MenuItem>
                            <Tips
                                identity={tipIdentity}
                                handle={conversation.handle}
                                label={t`Send a tip`}
                                closeOnSuccess
                                tooltipDisabled
                                className="px-3 py-1 !text-main hover:bg-bg"
                                onClick={close}
                                onSuccess={onTipSuccess}
                            />
                        </MenuItem>
                    ) : null}
                    <MenuItem>
                        <MenuButton
                            onClick={() => {
                                notifyNotAvailable();
                                close();
                            }}
                        >
                            {conversation.isHidden ? (
                                <EyeIcon width={18} height={18} />
                            ) : (
                                <EyeSlashIcon width={18} height={18} />
                            )}
                            <span className="font-bold">
                                {conversation.isHidden ? (
                                    <Trans>Show conversation</Trans>
                                ) : (
                                    <Trans>Hide conversation</Trans>
                                )}
                            </span>
                        </MenuButton>
                    </MenuItem>
                    <MenuItem>
                        <MenuButton
                            className="text-danger"
                            onClick={() => {
                                notifyNotAvailable();
                                close();
                            }}
                        >
                            <TrashIcon width={18} height={18} />
                            <span className="font-bold">
                                <Trans>Delete conversation</Trans>
                            </span>
                        </MenuButton>
                    </MenuItem>
                </MenuGroup>
            )}
        </MoreActionMenu>
    );
});
