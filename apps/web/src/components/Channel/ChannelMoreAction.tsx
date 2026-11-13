'use client';

import { Source } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuItem, type MenuProps } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';
import urlcat from 'urlcat';

import { CopyLinkButton } from '#/components/Actions/CopyLinkButton.js';
import { MuteChannelButton } from '#/components/Actions/MuteChannelButton.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { getClubShareUrl } from '#/helpers/getChannelUrl.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';
import { useToggleMutedChannel } from '#/hooks/useToggleMutedChannel.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface MoreProps extends Omit<MenuProps<'div'>, 'className'> {
    channel: Channel;
    className?: string;
    /** Renders the plain glyph in this box instead of the outlined square (the title bar). */
    buttonClassName?: string;
}

export const ChannelMoreAction = memo<MoreProps>(function ChannelMoreAction({ channel, buttonClassName }) {
    const isLogin = useIsLoginFirefly();
    const [{ loading: channelBlocking }, toggleBlockChannel] = useToggleMutedChannel();

    const longUrl = useShareUrl(urlcat(SITE_URL, getClubShareUrl(channel)));
    const { register } = useShortShareUrl(longUrl);

    return (
        <MoreActionMenu
            source={channel.source}
            tooltip={channelBlocking ? undefined : <Trans>More</Trans>}
            button={
                channelBlocking ? (
                    <span className="inline-flex size-8 items-center justify-center">
                        <LoadingIcon size="sm" />
                    </span>
                ) : buttonClassName ? (
                    <MoreIcon width={22} height={22} className="shrink-0" />
                ) : (
                    <span className="inline-flex size-8 items-center justify-center rounded-lg border border-lightLineSecond">
                        <MoreIcon width={21} height={21} />
                    </span>
                )
            }
            buttonClassName={channelBlocking ? undefined : buttonClassName}
        >
            <MenuGroup>
                <MenuItem>{({ close }) => <CopyLinkButton getLink={register} onClick={close} />}</MenuItem>
                {isLogin && channel.source === Source.Farcaster ? (
                    <MenuItem>
                        {({ close }) => (
                            <MuteChannelButton channel={channel} onToggle={toggleBlockChannel} onClick={close} />
                        )}
                    </MenuItem>
                ) : null}
            </MenuGroup>
        </MoreActionMenu>
    );
});
