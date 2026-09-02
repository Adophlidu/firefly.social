import DollarIcon from '@dimensiondev/assets/dollar.svg';
import EyeIcon from '@dimensiondev/assets/eye.svg';
import EyeSlashIcon from '@dimensiondev/assets/eye-slash.svg';
import FollowUserIcon from '@dimensiondev/assets/follow-user.svg';
import MoreIcon from '@dimensiondev/assets/more.svg';
import MuteIcon from '@dimensiondev/assets/mute.svg';
import PinnedIcon from '@dimensiondev/assets/pinned.svg';
import TrashIcon from '@dimensiondev/assets/trash.svg';
import UnmuteIcon from '@dimensiondev/assets/unmute.svg';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/dm';
import { isSameDmAccount } from '@dimensiondev/orb-chat';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { type DmTipResult, enqueueInfoMessage, enqueueMessageFromError, requestTip } from '#/bridge/host.js';
import { formatDmHandle } from '#/components/DirectMessages/formatDmHandle.js';
import type { DirectMessageConversation, DmTipIdentity } from '#/components/DirectMessages/types.js';

interface ConversationMoreMenuProps {
    /** The signed-in account, used to keep the tip action off the user's own conversation. */
    account: string;
    conversation: DirectMessageConversation;
    tipIdentity: DmTipIdentity;
    onTipSuccess: (result: DmTipResult) => Promise<void>;
}

// Pin / follow / mute / hide / delete have no chat API yet; the menu matches the design and the
// pending items surface a notice instead of silently doing nothing.
function notifyNotAvailable() {
    enqueueInfoMessage(t`This action is not available yet.`);
}

export const ConversationMoreMenu = memo(function ConversationMoreMenu({
    account,
    conversation,
    tipIdentity,
    onTipSuccess,
}: ConversationMoreMenuProps) {
    // apps/web hides this entry when the target is one of the signed-in user's own profiles. DM
    // only knows the active Lens account, so it screens out the self-tip case here and leaves the
    // full eligibility check to the host, which owns the tip modal.
    const shouldShowTips =
        envs.external.NEXT_PUBLIC_TIPS === STATUS.Enabled && !isSameDmAccount(account, tipIdentity.id);
    const displayHandle = formatDmHandle(conversation.handle) || conversation.name;

    const handleTipClick = async (close: () => void) => {
        close();

        try {
            const result = await requestTip(tipIdentity, conversation.handle || null);
            // A null result is the host declining — the user dismissed the modal, or tips are not
            // available for this peer. Neither is a failure, so neither gets a toast.
            if (result) await onTipSuccess(result);
        } catch (error) {
            enqueueMessageFromError(error, t`The tip could not be sent.`);
        }
    };

    return (
        <MoreActionMenu
            className="z-10"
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
                            <MenuButton onClick={() => void handleTipClick(close)}>
                                <DollarIcon width={18} height={18} />
                                <span className="font-bold">
                                    <Trans>Send a tip</Trans>
                                </span>
                            </MenuButton>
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
