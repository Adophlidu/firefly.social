import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/dm';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { DollarCircleIcon } from '@dimensiondev/icons/DollarCircleIcon';
import { EyeIcon } from '@dimensiondev/icons/EyeIcon';
import { EyeOffIcon } from '@dimensiondev/icons/EyeOffIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { PinIcon } from '@dimensiondev/icons/PinIcon';
import { UserAddIcon } from '@dimensiondev/icons/UserAddIcon';
import { UserRemoveIcon } from '@dimensiondev/icons/UserRemoveIcon';
import { VolumeIcon } from '@dimensiondev/icons/VolumeIcon';
import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import { isSameDmAccount } from '@dimensiondev/orb-chat';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useRef, useState } from 'react';

import {
    type DmProfileRelation,
    type DmTipIneligibleReason,
    type DmTipResult,
    enqueueInfoMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
    getProfileRelation,
    isDmTipIneligible,
    isHostAvailable,
    requestTip,
    toggleProfileFollow,
    toggleProfileMute,
} from '#/bridge/host.js';
import { formatDmHandle } from '#/components/DirectMessages/formatDmHandle.js';
import type { DirectMessageConversation, DmTipIdentity } from '#/components/DirectMessages/types.js';

interface ConversationMoreMenuProps {
    /** The signed-in account, used to keep the peer actions off the user's own conversation. */
    account: string;
    conversation: DirectMessageConversation;
    tipIdentity: DmTipIdentity;
    onTipSuccess: (result: DmTipResult) => Promise<void>;
}

// Pin / hide / delete have no chat API yet, and follow / mute have no host to run through when this
// app is opened standalone. The menu matches the design either way, and an item that cannot act
// says so instead of silently doing nothing.
function notifyNotAvailable() {
    enqueueInfoMessage(t`This action is not available yet.`);
}

/**
 * Explains a tip the host refused to offer. `no-wallet` returns nothing on purpose: the host has
 * already named the peer in its own warning, and a second toast would just repeat it.
 */
function resolveIneligibleMessage(reason: DmTipIneligibleReason) {
    switch (reason) {
        case 'self-tip':
            return t`You can't send a tip to yourself.`;
        case 'tips-disabled':
            return t`Tips are not available right now.`;
        case 'no-wallet':
            return null;
        default:
            return null;
    }
}

export const ConversationMoreMenu = memo(function ConversationMoreMenu({
    account,
    conversation,
    tipIdentity,
    onTipSuccess,
}: ConversationMoreMenuProps) {
    // apps/web hides these entries when the target is one of the signed-in user's own profiles. DM
    // only knows the active Lens account, so it screens out that case here and leaves the full
    // eligibility check to the host, which owns the modals.
    const isSelf = isSameDmAccount(account, tipIdentity.id);
    const shouldShowTips = envs.external.NEXT_PUBLIC_TIPS === STATUS.Enabled && !isSelf;
    const displayHandle = formatDmHandle(conversation.handle) || conversation.name;
    const peerHandle = conversation.handle || null;

    /**
     * How the host sees the peer's *Lens profile* — deliberately not `conversation.isMuted`, which
     * is Orb's per-conversation mute flag. Follow and Mute here act on the profile, so the labels
     * have to come from the profile relation or they would contradict what the action does.
     *
     * Null until the host answers (and if it never can), leaving the optimistic Follow/Mute labels.
     */
    const [relation, setRelation] = useState<DmProfileRelation | null>(null);
    const [isToggling, setIsToggling] = useState(false);
    /**
     * The peer whose relation is settled, so reopening the menu does not re-ask. Latched only on an
     * answer we can use: a null one means the host could not say — signed out, or a transient
     * failure — and the very next open must be free to ask again, or a login the user completes
     * through the follow action would leave the labels stale for the life of this mount.
     */
    const settledPeerRef = useRef<string | null>(null);
    /** The peer a lookup is already in flight for, so two quick opens do not both ask. */
    const pendingPeerRef = useRef<string | null>(null);
    /**
     * Mirrors `isToggling` for the guard. State cannot gate a double click: both clicks land before
     * React re-renders, so both would pass and the host would stack two confirmations.
     */
    const isTogglingRef = useRef(false);

    useEffect(() => {
        // A different conversation is a different peer: drop the stale relation and allow a re-ask.
        settledPeerRef.current = null;
        pendingPeerRef.current = null;
        setRelation(null);
    }, [tipIdentity.id]);

    const handleMenuOpenChange = useCallback(
        (open: boolean) => {
            // Lazy on purpose: the relation costs a host round trip and most conversations are read
            // without ever opening this menu.
            const peerId = tipIdentity.id;
            if (!open || isSelf || !peerId) return;
            if (settledPeerRef.current === peerId || pendingPeerRef.current === peerId) return;
            pendingPeerRef.current = peerId;

            void getProfileRelation(tipIdentity, peerHandle).then((result) => {
                if (pendingPeerRef.current === peerId) pendingPeerRef.current = null;
                if (!result) return;
                settledPeerRef.current = peerId;
                setRelation(result);
            });
        },
        [isSelf, peerHandle, tipIdentity],
    );

    const handleTipClick = async (close: () => void) => {
        close();

        try {
            const result = await requestTip(tipIdentity, peerHandle);
            // Null means the user simply closed the modal (or was sent to log in) — not a failure,
            // so no toast. An ineligible marker is the host refusing outright, which the user would
            // otherwise experience as a button that does nothing.
            if (!result) return;
            if (isDmTipIneligible(result)) {
                const message = resolveIneligibleMessage(result.reason);
                if (message) enqueueInfoMessage(message);
                return;
            }
            await onTipSuccess(result);
        } catch (error) {
            enqueueMessageFromError(error, t`The tip could not be sent.`);
        }
    };

    const isFollowing = !!relation?.following;
    const isMuted = !!relation?.muted;

    /**
     * Opens the toggle. `false` means the click must not proceed — either one is already running,
     * or there is no host to run it through, in which case the user is told rather than left with a
     * button that silently does nothing.
     */
    const beginToggle = () => {
        if (isTogglingRef.current) return false;
        if (!isHostAvailable()) {
            // Standalone (dev) builds: these actions only exist through firefly.social.
            notifyNotAvailable();
            return false;
        }

        isTogglingRef.current = true;
        setIsToggling(true);
        return true;
    };

    const endToggle = () => {
        isTogglingRef.current = false;
        setIsToggling(false);
    };

    const handleFollowClick = async (close: () => void) => {
        close();
        if (!beginToggle()) return;

        try {
            const result = await toggleProfileFollow(tipIdentity, peerHandle, isFollowing);
            // Null is the host asking the user to log in first — nothing happened, so stay quiet.
            if (!result) return;
            // The post-action state is authoritative, so stop re-asking the host for this peer.
            settledPeerRef.current = tipIdentity.id;
            setRelation((previous) => ({ following: result.following, muted: previous?.muted ?? false }));
            enqueueSuccessMessage(result.following ? t`Followed ${displayHandle}` : t`Unfollowed ${displayHandle}`);
        } catch (error) {
            enqueueMessageFromError(
                error,
                isFollowing ? t`Failed to unfollow ${displayHandle}.` : t`Failed to follow ${displayHandle}.`,
            );
        } finally {
            endToggle();
        }
    };

    const handleMuteClick = async (close: () => void) => {
        close();
        if (!beginToggle()) return;

        try {
            const result = await toggleProfileMute(tipIdentity, peerHandle, isMuted);
            // Null covers the login prompt and a dismissed confirmation; neither is a failure.
            if (!result) return;
            settledPeerRef.current = tipIdentity.id;
            setRelation((previous) => ({ following: previous?.following ?? false, muted: result.muted }));
            enqueueSuccessMessage(result.muted ? t`Muted ${displayHandle}` : t`Unmuted ${displayHandle}`);
        } catch (error) {
            enqueueMessageFromError(
                error,
                isMuted ? t`Failed to unmute ${displayHandle}.` : t`Failed to mute ${displayHandle}.`,
            );
        } finally {
            endToggle();
        }
    };

    return (
        <MoreActionMenu
            className="z-10"
            onMenuOpenChange={handleMenuOpenChange}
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
                            <PinIcon variant="filled" width={18} height={18} />
                            <span className="font-bold">
                                {conversation.isPinned ? <Trans>Unpin</Trans> : <Trans>Pin</Trans>}
                            </span>
                        </MenuButton>
                    </MenuItem>
                    {isSelf ? null : (
                        <MenuItem>
                            <MenuButton disabled={isToggling} onClick={() => void handleFollowClick(close)}>
                                {isFollowing ? (
                                    <UserRemoveIcon width={18} height={18} />
                                ) : (
                                    <UserAddIcon width={18} height={18} />
                                )}
                                <span className="font-bold">
                                    {isFollowing ? (
                                        <Trans>Unfollow {displayHandle}</Trans>
                                    ) : (
                                        <Trans>Follow {displayHandle}</Trans>
                                    )}
                                </span>
                            </MenuButton>
                        </MenuItem>
                    )}
                    {isSelf ? null : (
                        <MenuItem>
                            <MenuButton disabled={isToggling} onClick={() => void handleMuteClick(close)}>
                                {isMuted ? (
                                    <VolumeIcon width={18} height={18} />
                                ) : (
                                    <VolumeOffIcon width={18} height={18} />
                                )}
                                <span className="font-bold">
                                    {isMuted ? (
                                        <Trans>Unmute {displayHandle}</Trans>
                                    ) : (
                                        <Trans>Mute {displayHandle}</Trans>
                                    )}
                                </span>
                            </MenuButton>
                        </MenuItem>
                    )}
                    {shouldShowTips ? (
                        <MenuItem>
                            <MenuButton onClick={() => void handleTipClick(close)}>
                                <DollarCircleIcon width={18} height={18} />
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
                                <EyeOffIcon width={18} height={18} />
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
                            <DeleteIcon width={18} height={18} />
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
