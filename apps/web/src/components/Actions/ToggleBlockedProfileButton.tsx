'use client';

import { useHover } from '@dimensiondev/hooks/useHover';
import { BlockIcon } from '@dimensiondev/icons/BlockIcon';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, useRef } from 'react';

import { useToggleBlockedProfile } from '#/hooks/useToggleBlockedProfile.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface Props extends Omit<ClickableButtonProps, 'children'> {
    profile: Profile;
    variant?: 'text' | 'icon';
}

export const ToggleBlockedProfileButton = memo(function ToggleBlockedProfileButton({
    profile,
    variant = 'text',
    className,
    ...rest
}: Props) {
    const hoverRef = useRef<HTMLButtonElement>(null!);
    const isHover = useHover(hoverRef);
    const [{ loading }, unblock] = useToggleBlockedProfile(profile.source);

    return (
        <ClickableButton
            {...rest}
            ref={hoverRef}
            className={classNames(
                'flex h-8 items-center justify-center rounded-full border text-medium font-semibold transition-all',
                isHover ? 'border-danger border-opacity-50' : 'border-danger bg-danger text-white',
                variant === 'text' ? 'min-w-[112px]' : 'size-8 shrink-0 !border-transparent',
                className,
            )}
            loading={loading}
            onClick={() => unblock(profile)}
        >
            {variant === 'icon' ? (
                <BlockIcon className="size-4 shrink-0" />
            ) : isHover ? (
                <Trans>Unblock</Trans>
            ) : (
                <Trans>Blocked</Trans>
            )}
        </ClickableButton>
    );
});
