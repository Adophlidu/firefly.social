'use client';

import { GiftIcon } from '@dimensiondev/icons/GiftIcon';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { goBack } from '#/helpers/navigation.js';

export function ArrowLeftIcon() {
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
}

/** Back on the left (mobile only), the My Rewards pill top-right as in Figma. */
export const TopBar = memo(function TopBar({ showRewards, onOpenRewards }: TopBarProps) {
    const t = useTranslations('cs2');

    return (
        <header className="bg-cs2-bg/80 sticky top-0 z-30 flex h-14 items-center justify-between px-4 backdrop-blur-md sm:absolute sm:inset-x-0 sm:h-auto sm:justify-end sm:bg-transparent sm:p-4 sm:backdrop-blur-none">
            <button type="button" aria-label={t('back')} onClick={goBack} className="-ml-1 p-1 text-white sm:hidden">
                <ArrowLeftIcon />
            </button>
            {showRewards ? (
                <button
                    type="button"
                    onClick={onOpenRewards}
                    className="border-cs2-gold/50 text-cs2-gold hover:border-cs2-gold flex items-center gap-1.5 rounded-full border bg-[rgba(217,170,67,0.12)] px-4 py-2 font-sans text-sm leading-5 font-medium backdrop-blur-sm transition-colors hover:bg-[rgba(217,170,67,0.2)]"
                >
                    <GiftIcon className="size-5" />
                    {t('myRewards')}
                </button>
            ) : null}
        </header>
    );
});
