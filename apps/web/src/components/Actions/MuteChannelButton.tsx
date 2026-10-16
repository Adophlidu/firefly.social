'use client';

import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import type { ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface Props extends Omit<ClickableButtonProps, 'children' | 'onToggle'> {
    channel: Channel;
    onToggle?(channel: Channel): Promise<boolean>;
}

export const MuteChannelButton = memo(function MuteChannelButton({ channel, ref, onToggle, onClick, ...rest }: Props) {
    const muted = channel.blocked;

    return (
        <MenuButton
            {...rest}
            onClick={async (event) => {
                onClick?.(event);
                const confirmed = !muted
                    ? await openAndWaitForCloseConfirmModal({
                          title: muted ? <Trans>Unmute /{channel.id}</Trans> : <Trans>Mute /{channel.id}</Trans>,
                          content: (
                              <div className="text-main">
                                  <Trans>All posts from /{channel.id} will be hidden from you</Trans>
                              </div>
                          ),
                          variant: 'normal',
                      })
                    : true;

                if (!onToggle || !confirmed) return;
                const result = await onToggle(channel);
                if (result === false) {
                    enqueueErrorMessage(
                        muted ? t`Failed to unmute /${channel.id}.` : t`Failed to mute /${channel.id}.`,
                    );
                }
            }}
            ref={ref}
        >
            <VolumeOffIcon width={18} height={18} />
            <span className="font-bold leading-[22px] text-main">
                {muted ? <Trans>Unmute /{channel.id}</Trans> : <Trans>Mute /{channel.id}</Trans>}
            </span>
        </MenuButton>
    );
});
