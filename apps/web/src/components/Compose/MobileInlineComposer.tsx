'use client';

import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ProfileAvatar } from '#/components/ProfileAvatar.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import { useCurrentProfileFirstAvailable } from '#/hooks/useCurrentProfile.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

interface MobileInlineComposerProps {
    /** Posts into this club when composing from a club feed. */
    channel?: Channel;
    className?: string;
}

/** The compose entry at the top of a mobile timeline; it scrolls away with the feed. */
export const MobileInlineComposer = memo(function MobileInlineComposer({
    channel,
    className,
}: MobileInlineComposerProps) {
    const isLogin = useIsLogin();
    const profile = useCurrentProfileFirstAvailable();

    if (!isLogin) return null;

    return (
        <button
            type="button"
            aria-label={t`Compose`}
            className={cn(
                'flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left outline-none focus-visible:bg-lightBg active:bg-lightBg md:hidden',
                className,
            )}
            onClick={() => openComposeModal({ type: 'compose', channel })}
        >
            {profile ? <ProfileAvatar profile={profile} size={40} enableSourceIcon={false} /> : null}
            <span className="min-w-0 flex-1 truncate text-medium text-secondary">
                <Trans>What&apos;s happening...</Trans>
            </span>
            <ImageIcon width={20} height={20} className="shrink-0 text-fireflyBrand" />
        </button>
    );
});
