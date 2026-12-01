'use client';

import { SORTED_SOCIAL_SOURCES, SUPPORTED_ANONYMOUS_POST_SOURCES } from '@dimensiondev/constants/computed';
import { type SocialSource, Source } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useRef, useState } from 'react';

import type { ComposeActionTriggerProps } from '#/components/Compose/ComposeActions/types.js';
import { usePillStyles } from '#/components/Compose/ComposeActions/usePillStyles.js';
import { PostBy } from '#/components/Compose/PostBy.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { isTakeCompose } from '#/helpers/isTakeCompose.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { postFeatures } from '#/settings/post.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

const TAKE_SOURCES: SocialSource[] = [Source.Lens];

interface ActionProps extends ComposeActionTriggerProps {
    hasError: boolean;
}

export const PlatformAction = memo(function PlatformAction({ hasError, expanded, onToggle }: ActionProps) {
    const compositePost = useCompositePost();
    const { availableSources, parentPost, isAnonymous } = compositePost;
    // A Take always publishes to Lens through the Firefly Lens account, so its platform is fixed.
    const isTake = isTakeCompose(compositePost);
    const { type, sealedSource } = useComposeStateStore();
    const profilesAll = useCurrentProfilesAll();

    const pillRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const isMedium = useIsMedium();
    const styles = usePillStyles();

    const disabled =
        isTake ||
        (type !== 'quote' &&
            (sealedSource && postFeatures.anonymousPost(sealedSource) ? type !== 'reply' : true) &&
            availableSources.some((x) => !!parentPost[x])) ||
        hasError;

    const renderButtonContent = (expanded: boolean) => (
        <>
            <div className={cn('text-nowrap text-[14px] leading-[18px]', styles.text)}>
                <Trans>Share to</Trans>
            </div>
            <span className="flex items-center gap-x-1 font-bold">
                {(isTake
                    ? TAKE_SOURCES
                    : availableSources.filter(
                          (x) =>
                              (!!profilesAll[x] || (isAnonymous && SUPPORTED_ANONYMOUS_POST_SOURCES.includes(x))) &&
                              SORTED_SOCIAL_SOURCES.includes(x),
                      )
                ).map((y) => (
                    <SocialSourceIcon key={y} source={y} size={14} />
                ))}
            </span>
            {!disabled ? (
                <ChevronDownIcon
                    className={cn('size-4 transition-transform', styles.chevron, expanded ? '' : '-rotate-90')}
                    aria-hidden="true"
                />
            ) : null}
        </>
    );

    if (isMedium)
        return (
            <div ref={pillRef} className={cn('flex items-center gap-x-1', styles.pill)}>
                <button
                    type="button"
                    className={cn(
                        'flex cursor-pointer items-center gap-1 focus:outline-none disabled:cursor-default',
                        styles.text,
                    )}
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
        <div className={cn('flex items-center gap-x-1', styles.pill)}>
            <ClickableButton
                className={cn(
                    'flex items-center gap-1 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                    styles.text,
                )}
                onClick={() => setOpen(true)}
                disabled={disabled}
            >
                {renderButtonContent(open)}
            </ClickableButton>
            <BottomSheet open={open} onClose={() => setOpen(false)}>
                <PostBy />
            </BottomSheet>
        </div>
    );
});
