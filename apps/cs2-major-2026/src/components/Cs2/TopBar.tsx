'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { goBack } from '#/helpers/navigation.js';

function GiftIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
                d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8M2 8h20v4H2zM12 21V8"
                stroke="currentColor"
                strokeWidth={1.6}
            />
            <path
                d="M12 8H7.5a2.5 2.5 0 1 1 0-5C11 3 12 8 12 8Zm0 0h4.5a2.5 2.5 0 1 0 0-5C13 3 12 8 12 8Z"
                stroke="currentColor"
                strokeWidth={1.6}
            />
        </svg>
    );
}

function BackIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
                d="M15 19.92 8.48 13.4a1.98 1.98 0 0 1 0-2.8L15 4.08"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

interface TopBarProps {
    /** My Rewards shows only for joined users after the start. */
    showRewards: boolean;
    onOpenRewards: () => void;
    /** Inside the rewards view, back returns to the event instead of leaving it. */
    onBack?: () => void;
}

/** Back on the left (mobile), My Rewards pill on the right. */
export const TopBar = memo(function TopBar({ showRewards, onOpenRewards, onBack }: TopBarProps) {
    const t = useTranslations('cs2');

    return (
        <header className="bg-cs2-bg/80 sticky top-0 z-30 flex h-14 items-center justify-between px-4 backdrop-blur-md sm:static sm:h-auto sm:bg-transparent sm:px-8 sm:pt-6 sm:backdrop-blur-none">
            <button
                type="button"
                aria-label={t('back')}
                onClick={onBack ?? goBack}
                className={cn('-ml-1 p-1 text-white', !onBack ? 'sm:invisible' : null)}
            >
                <BackIcon />
            </button>
            {showRewards ? (
                <button
                    type="button"
                    onClick={onOpenRewards}
                    className="border-cs2-gold/70 text-cs2-gold flex items-center gap-2 rounded-full border bg-black/60 px-4 py-2 font-mono text-xs font-bold transition-colors hover:bg-black"
                >
                    <GiftIcon />
                    {t('myRewards')}
                </button>
            ) : null}
        </header>
    );
});
