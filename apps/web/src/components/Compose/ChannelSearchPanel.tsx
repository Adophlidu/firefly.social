'use client';

import AddIcon from '@dimensiondev/assets/add-circle-linear.svg';
import SearchIcon from '@dimensiondev/assets/search.svg';
import UserIcon from '@dimensiondev/assets/user.svg';
import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { PopoverPanel, Transition } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { Fragment, type HTMLProps, useState } from 'react';

import { Avatar } from '#/components/Avatar.js';
import { SearchInput } from '#/components/Search/SearchInput.js';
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
    const isMedium = useIsMedium();

    const [inputText, setInputText] = useState('');
    const { updateChannel } = useComposeStateStore();
    const { channel: selectedChannel, rpPayload } = useCompositePost();

    const { data, isLoading, isError } = useSearchChannels(inputText, source, !!rpPayload, selectedChannel[source]);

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
            return <SocialSourceIcon source={channel.source} className="mr-2 size-6" />;
        }
        return (
            <Avatar className="mr-2 shrink-0 rounded-full border" src={channel.imageUrl} size={24} alt={channel.name} />
        );
    };

    const ListBox = (
        <div className={classNames('no-scrollbar overflow-auto', className)} {...rest}>
            {isLoading ? (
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
                                className={classNames(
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
                                            className={classNames(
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
                                    <AddIcon className="size-5 shrink-0 text-main" />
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

    const content = (
        <div className="flex flex-col gap-2 md:bg-lightBottom md:dark:bg-darkBottom">
            {[Source.Farcaster, Source.Lens].includes(source) ? InputBox : null}
            {ListBox}
        </div>
    );

    if (isMedium)
        return (
            <Transition
                as={Fragment}
                enter="transition ease-out duration-200"
                enterFrom="opacity-0 translate-y-1"
                enterTo="opacity-100"
                leave="transition ease-in duration-150"
                leaveFrom="opacity-100"
                leaveTo="opacity-0 translate-y-1"
            >
                <PopoverPanel
                    portal
                    anchor="top"
                    className={classNames(
                        'no-scrollbar absolute bottom-full right-0 z-10 w-[350px] -translate-y-3 rounded-lg bg-lightBottom py-3 text-medium shadow-popover dark:border dark:border-line dark:bg-darkBottom dark:shadow-none',
                        {
                            '[--anchor-max-height:264px]': [Source.Farcaster, Source.Lens].includes(source),
                        },
                    )}
                >
                    {content}
                </PopoverPanel>
            </Transition>
        );

    return content;
}
