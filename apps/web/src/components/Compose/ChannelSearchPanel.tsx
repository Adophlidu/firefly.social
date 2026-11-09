'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { AddCircleIcon } from '@dimensiondev/icons/AddCircleIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { UserIcon } from '@dimensiondev/icons/UserIcon';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { cn } from '@dimensiondev/utils/cn';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Trans } from '@lingui/react/macro';
import { Fragment, type HTMLProps, useState } from 'react';

import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { openPostRestrictionModal } from '#/controllers/openPostRestrictionModal.js';
import { isSameChannel } from '#/helpers/isSameChannel.js';
import { resolveChannelName } from '#/helpers/resolveChannelName.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useSearchChannels } from '#/hooks/useSearchChannel.js';
import {
    canRequestLensClubMembership,
    resolveChannelMembershipStatus,
} from '#/providers/lens/resolveChannelMembershipStatus.js';
import {
    captureFarcasterChannelChangeClickEvent,
    captureLensClubChangeClickEvent,
} from '#/providers/telemetry/captureClickEvent.js';
import type { Channel } from '#/providers/types/SocialMedia.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

interface ChannelSearchPanelProps extends HTMLProps<HTMLDivElement> {
    onSelected?: () => void;
    source: SocialSource;
}

export function ChannelSearchPanel({ onSelected, className, source, ...rest }: ChannelSearchPanelProps) {
    const [inputText, setInputText] = useState('');
    const { updateChannel } = useComposeStateStore();
    const { channel: selectedChannel, rpPayload } = useCompositePost();

    const { data, isSearchPending, isError } = useSearchChannels(
        inputText,
        source,
        !!rpPayload,
        selectedChannel[source],
    );

    const InputBox = (
        <div className="relative mx-0 flex h-10 grow items-center rounded-xl bg-lightBg px-3 text-main md:mx-3">
            <SearchIcon width={18} height={18} className="shrink-0" />
            <SearchInput
                className="h-8"
                value={inputText}
                onChange={(ev) => setInputText(ev.currentTarget.value)}
                onClear={() => setInputText('')}
            />
        </div>
    );
    const renderChannelIcon = (channel: Channel) => {
        if (channel.id === 'home' && !channel.imageUrl) {
            return <SocialSourceIcon source={channel.source} size={24} className="mr-2 shrink-0" />;
        }
        return (
            <Avatar className="mr-2 shrink-0 rounded-full border" src={channel.imageUrl} size={24} alt={channel.name} />
        );
    };

    const ListBox = (
        <div className={cn('no-scrollbar overflow-auto', className)} {...rest}>
            {isSearchPending && !data?.length ? (
                <div className="m-auto flex h-[100px] items-center justify-center text-center text-sm text-main">
                    <LoadingIcon />
                </div>
            ) : isError ? (
                <p className="m-auto flex h-[100px] items-center justify-center text-center text-sm text-main">
                    <Trans>Something went wrong. Please try again.</Trans>
                </p>
            ) : !data?.length ? (
                <p className="m-auto flex h-[100px] items-center justify-center text-center text-sm text-main">
                    <Trans>There is no data available for display.</Trans>
                </p>
            ) : (
                data.map((channel) => {
                    const isSelected = isSameChannel(channel, selectedChannel[channel.source]);
                    const membershipStatus =
                        channel.source === Source.Lens ? resolveChannelMembershipStatus(channel) : undefined;
                    const isUnjoinedLensClub =
                        channel.source === Source.Lens && membershipStatus !== 'joined' && channel.id !== 'home';
                    const isDisabledLensClub = isUnjoinedLensClub && !canRequestLensClubMembership(channel);
                    const channelName = resolveChannelName(channel, false);

                    return channel.unavailable || !channelName ? null : (
                        <Fragment key={channel.id}>
                            <div
                                className={cn(
                                    'flex h-12 items-center justify-between px-3 transition duration-150 ease-in',
                                    isDisabledLensClub
                                        ? 'cursor-not-allowed opacity-60'
                                        : 'cursor-pointer hover:bg-lightBg',
                                )}
                                aria-disabled={isDisabledLensClub}
                                onClick={async () => {
                                    if (isUnjoinedLensClub) {
                                        if (!canRequestLensClubMembership(channel)) return;
                                        onSelected?.();
                                        const outcome = await openPostRestrictionModal({ channel });
                                        if (outcome === 'joined') {
                                            updateChannel({
                                                ...channel,
                                                isMember: true,
                                                canJoin: false,
                                                canLeave: true,
                                                membershipStatus: 'joined',
                                            });
                                        }
                                        captureLensClubChangeClickEvent();
                                        return;
                                    }

                                    if (!isSelected) updateChannel(channel);
                                    onSelected?.();
                                    if (channel.source === Source.Farcaster) captureFarcasterChannelChangeClickEvent();
                                    if (channel.source === Source.Lens) captureLensClubChangeClickEvent();
                                }}
                            >
                                <div
                                    className="flex h-6 items-center overflow-hidden"
                                    style={{ width: 'calc(100% - 40px)' }}
                                >
                                    {renderChannelIcon(channel)}
                                    <div
                                        className="flex items-center gap-1 text-secondary"
                                        style={{ width: 'calc(100% - 34px)' }}
                                    >
                                        <span
                                            className={cn(
                                                'max-w-[70%] truncate font-bold',
                                                isSelected ? 'text-main' : '',
                                            )}
                                        >
                                            {channelName}
                                        </span>
                                        {channel.followerCount ? (
                                            <data className="flex items-center gap-1" value={channel.followerCount}>
                                                <UserIcon width={16} height={16} />
                                                <span className="">{nFormatter(channel.followerCount)}</span>
                                            </data>
                                        ) : null}
                                    </div>
                                </div>
                                {isUnjoinedLensClub && canRequestLensClubMembership(channel) ? (
                                    <AddCircleIcon className="size-5 shrink-0 text-main" />
                                ) : (
                                    <CircleCheckboxIcon checked={isSelected} />
                                )}
                            </div>
                        </Fragment>
                    );
                })
            )}
        </div>
    );

    return (
        <div className="flex flex-col gap-2 md:bg-lightBottom md:py-3 md:dark:bg-darkBottom">
            {[Source.Farcaster, Source.Lens].includes(source) ? InputBox : null}
            {ListBox}
        </div>
    );
}
