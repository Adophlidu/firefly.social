'use client';

import { SORTED_SOCIAL_SOURCES, SUPPORTED_ANONYMOUS_POST_SOURCES } from '@dimensiondev/constants/computed';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Popover as PopoverModal } from '@dimensiondev/ui/Popover';
import { classNames } from '@dimensiondev/utils/classNames';
import { Popover, PopoverButton } from '@headlessui/react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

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

    const [open, setOpen] = useState(false);
    const isMedium = useIsMedium();

    const disabled =
        (type !== 'quote' &&
            (sealedSource && postFeatures.anonymousPost(sealedSource) ? type !== 'reply' : true) &&
            availableSources.some((x) => !!parentPost[x])) ||
        hasError;

    const renderButtonContent = (expanded: boolean) => (
        <>
            <div className="text-nowrap text-[14px] leading-[18px] text-main">
                <Trans>Share to</Trans>
            </div>
            <span className="flex items-center gap-x-1 font-bold">
                {availableSources
                    .filter(
                        (x) =>
                            (!!profilesAll[x] || (isAnonymous && SUPPORTED_ANONYMOUS_POST_SOURCES.includes(x))) &&
                            SORTED_SOCIAL_SOURCES.includes(x),
                    )
                    .map((y) => (
                        <SocialSourceIcon key={y} source={y} size={14} />
                    ))}
            </span>
            {!disabled ? (
                <ChevronDownIcon
                    className={classNames('size-4 text-secondary transition-transform', expanded ? '' : '-rotate-90')}
                    aria-hidden="true"
                />
            ) : null}
        </>
    );

    if (isMedium)
        return (
            <Popover as="div" className="relative">
                {({ open: expanded }) => (
                    <>
                        <PopoverButton
                            className="flex cursor-pointer items-center gap-1 text-main focus:outline-none disabled:cursor-default"
                            disabled={disabled}
                        >
                            {renderButtonContent(expanded)}
                        </PopoverButton>
                        <PostBy />
                    </>
                )}
            </Popover>
        );

    return (
        <>
            <ClickableButton
                className="flex items-center gap-1 text-main focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => setOpen(true)}
                disabled={disabled}
            >
                {renderButtonContent(open)}
            </ClickableButton>
            <PopoverModal open={open} onClose={() => setOpen(false)}>
                <PostBy />
            </PopoverModal>
        </>
    );
});
