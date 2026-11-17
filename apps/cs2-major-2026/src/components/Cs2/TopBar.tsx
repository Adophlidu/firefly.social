'use client';

import { useTranslations } from 'next-intl';
import { memo } from 'react';

import GiftIcon from '#/assets/gift.svg';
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
                    className="flex items-center gap-2 rounded-full border border-[#e5e7eb] px-4 py-2 font-sans text-sm leading-5 font-medium text-[#d4af37] shadow-[0_10px_15px_-3px_rgba(0,0,0,0.1),0_4px_6px_-4px_rgba(0,0,0,0.1)] transition-colors hover:bg-white/5"
                >
                    <span className="flex size-6 items-center justify-center">
                        <GiftIcon width={20} height={22} />
                    </span>
                    {t('myRewards')}
                </button>
            ) : null}
        </header>
    );
});
