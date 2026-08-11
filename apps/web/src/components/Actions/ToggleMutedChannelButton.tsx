'use client';

import type { ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { ToggleMutedButton } from '@dimensiondev/ui/ToggleMutedButton';
import { Trans } from '@lingui/react/macro';
import { produce } from 'immer';
import { memo } from 'react';

import { queryClient } from '#/configs/queryClient.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { isSameChannel } from '#/helpers/isSameChannel.js';
import { useToggleMutedChannel } from '#/hooks/useToggleMutedChannel.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface Props extends Omit<ClickableButtonProps, 'children'> {
    channel: Channel;
}

const setQueryDataForChannel = (channel: Channel, isMuted: boolean) => {
    queryClient.setQueriesData<{ pages: Array<{ data: Channel[] }> }>(
        { queryKey: ['channels', channel.source, 'muted-list'] },
        (oldData) => {
            if (!oldData) return oldData;
            return produce(oldData, (draft) => {
                for (const page of draft.pages) {
                    if (!page) continue;

                    for (const mutedChannel of page.data) {
                        if (!isSameChannel(mutedChannel, channel)) continue;
                        mutedChannel.blocked = isMuted;
                    }
                }
            });
        },
    );
};

export const ToggleMutedChannelButton = memo(function ToggleMutedChannelButton({ channel, ...rest }: Props) {
    const isMuted = channel.blocked ?? true;

    const [{ loading }, toggleMutedChannel] = useToggleMutedChannel();

    const onToggle = async () => {
        if (!isMuted) {
            const confirmed = await openAndWaitForCloseConfirmModal({
                title: <Trans>Mute /{channel.name}</Trans>,
                content: (
                    <div className="text-main">
                        <Trans>Confirm you want to mute /{channel.name}?</Trans>
                    </div>
                ),
            });
            if (!confirmed) return;
        }
        const result = await toggleMutedChannel({ ...channel, blocked: isMuted });
        if (result) {
            setQueryDataForChannel(channel, !isMuted);
        }
    };

    return (
        <ToggleMutedButton
            {...rest}
            isMuted={isMuted}
            loading={loading}
            onClick={onToggle}
            muteLabel={<Trans>Mute</Trans>}
            mutingLabel={<Trans>Muting...</Trans>}
            unmuteLabel={<Trans>Unmute</Trans>}
            unmutingLabel={<Trans>Unmuting...</Trans>}
            mutedLabel={<Trans>Muted</Trans>}
        />
    );
});
