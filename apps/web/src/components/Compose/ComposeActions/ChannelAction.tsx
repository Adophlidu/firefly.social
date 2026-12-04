'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { cn } from '@dimensiondev/utils/cn';
import { MenuButton } from '@headlessui/react';
import { memo } from 'react';

import { ChannelSearchPanel } from '#/components/Compose/ChannelSearchPanel.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { resolveChannelName } from '#/helpers/resolveChannelName.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';

interface ActionProps {
    hasError: boolean;
    source: SocialSource;
}

export const ChooseChannelAction = memo(function ChooseChannelAction({ hasError, source }: ActionProps) {
    const { channel } = useCompositePost();

    return (
        <MoreActionMenu
            className="font-bold"
            disabled={hasError}
            menuButton={
                <MenuButton
                    disabled={hasError}
                    className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-highlight transition-colors hover:bg-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight disabled:cursor-not-allowed disabled:opacity-50 aria-expanded:bg-bg"
                >
                    {({ open }) => (
                        <>
                            <SocialSourceIcon source={source} size={14} />

                            <span className="text-[14px] leading-[18px]">
                                {channel[source] ? resolveChannelName(channel[source]) : null}
                            </span>
                            {!hasError ? (
                                <ChevronDownIcon
                                    className={cn(
                                        'size-4 text-highlight transition-transform',
                                        open ? '' : '-rotate-90',
                                    )}
                                    aria-hidden="true"
                                />
                            ) : null}
                        </>
                    )}
                </MenuButton>
            }
        >
            {({ close }) => (
                <MenuGroup className="w-[350px] p-0">
                    <ChannelSearchPanel source={source} onSelected={close} className="md:max-h-[192px]" />
                </MenuGroup>
            )}
        </MoreActionMenu>
    );
});
