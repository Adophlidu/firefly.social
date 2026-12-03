'use client';

import { SORTED_SOCIAL_SOURCES, SUPPORTED_ANONYMOUS_POST_SOURCES } from '@dimensiondev/constants/computed';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useRef, useState } from 'react';

import type { ComposeActionTriggerProps } from '#/components/Compose/ComposeActions/types.js';
import { PostBy } from '#/components/Compose/PostBy.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { postFeatures } from '#/settings/post.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

interface ActionProps extends ComposeActionTriggerProps {
    hasError: boolean;
}

export const PlatformAction = memo(function PlatformAction({ hasError, expanded, onToggle }: ActionProps) {
    const { availableSources, parentPost, isAnonymous } = useCompositePost();
    const { type, sealedSource } = useComposeStateStore();
    const profilesAll = useCurrentProfilesAll();

    const pillRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const isMedium = useIsMedium();

    const disabled =
        (type !== 'quote' &&
            (sealedSource && postFeatures.anonymousPost(sealedSource) ? type !== 'reply' : true) &&
            availableSources.some((x) => !!parentPost[x])) ||
        hasError;

    const renderButtonContent = (expanded: boolean) => (
        <>
            <div className="text-nowrap text-[14px] leading-[18px] text-highlight">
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
                    className={cn('size-4 text-highlight transition-transform', expanded ? '' : '-rotate-90')}
                    aria-hidden="true"
                />
            ) : null}
        </>
    );

    if (isMedium)
        return (
            <div ref={pillRef} className="flex items-center gap-x-1 font-bold">
                <button
                    type="button"
                    className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-highlight transition-colors hover:bg-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight disabled:cursor-default aria-expanded:bg-bg"
                    disabled={disabled}
                    aria-haspopup="dialog"
                    aria-expanded={expanded}
                    onClick={() => {
                        if (pillRef.current) onToggle(pillRef.current);
                    }}
                >
                    {renderButtonContent(expanded)}
                </button>
            </div>
        );

    return (
        <div className="flex items-center gap-x-1 font-bold">
            <ClickableButton
                className="flex items-center gap-1 rounded-full px-2 py-1 text-highlight transition-colors hover:bg-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight disabled:cursor-not-allowed disabled:opacity-50 aria-expanded:bg-bg"
                onClick={() => setOpen(true)}
                disabled={disabled}
                aria-expanded={open}
            >
                {renderButtonContent(open)}
            </ClickableButton>
            <BottomSheet open={open} onClose={() => setOpen(false)}>
                <PostBy />
            </BottomSheet>
        </div>
    );
});
