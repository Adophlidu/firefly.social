'use client';

import { SORTED_SOCIAL_SOURCES, SUPPORTED_ANONYMOUS_POST_SOURCES } from '@dimensiondev/constants/computed';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { cn } from '@dimensiondev/utils/cn';
import { MenuButton } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { PostBy } from '#/components/Compose/PostBy.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { postFeatures } from '#/settings/post.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

interface ActionProps {
    hasError: boolean;
}

export const PlatformAction = memo(function PlatformAction({ hasError }: ActionProps) {
    const { availableSources, parentPost, isAnonymous } = useCompositePost();
    const { type, sealedSource } = useComposeStateStore();
    const profilesAll = useCurrentProfilesAll();

    const disabled =
        (type !== 'quote' &&
            (sealedSource && postFeatures.anonymousPost(sealedSource) ? type !== 'reply' : true) &&
            availableSources.some((x) => !!parentPost[x])) ||
        hasError;

    return (
        <MoreActionMenu
            className="flex items-center gap-x-1 font-bold"
            disabled={disabled}
            menuButton={
                <MenuButton
                    disabled={disabled}
                    className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-highlight transition-colors hover:bg-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight disabled:cursor-default aria-expanded:bg-bg"
                >
                    {({ open }) => (
                        <>
                            <div className="text-nowrap text-[14px] leading-[18px] text-highlight">
                                <Trans>Share to</Trans>
                            </div>
                            <span className="flex items-center gap-x-1 font-bold">
                                {availableSources
                                    .filter(
                                        (x) =>
                                            (!!profilesAll[x] ||
                                                (isAnonymous && SUPPORTED_ANONYMOUS_POST_SOURCES.includes(x))) &&
                                            SORTED_SOCIAL_SOURCES.includes(x),
                                    )
                                    .map((y) => (
                                        <SocialSourceIcon key={y} source={y} size={14} />
                                    ))}
                            </span>
                            {!disabled ? (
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
            <MenuGroup className="w-[320px] p-0">
                <PostBy />
            </MenuGroup>
        </MoreActionMenu>
    );
});
