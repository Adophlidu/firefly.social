'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

import { MyRewards } from '#/app/cs2/components/MyRewards.js';

interface MyRewardsDialogProps {
    onClose: () => void;
}

/** Desktop My Rewards: a modal over the event page. Mobile keeps the full-page view. */
export function MyRewardsDialog({ onClose }: MyRewardsDialogProps) {
    const t = useTranslations('cs2.rewards');
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        // No close() on cleanup: it fires onClose, which StrictMode's remount would turn into an instant dismiss.
        const dialog = ref.current;
        if (dialog && !dialog.open) dialog.showModal();
    }, []);

    return (
        <dialog
            ref={ref}
            aria-labelledby="cs2-rewards-title"
            onClose={onClose}
            // A click on the dialog element itself is a click on the backdrop.
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            className="m-auto max-h-[min(720px,calc(100dvh-64px))] w-[480px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-3xl bg-[#f8f7f9] p-0 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.45)] backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex"
        >
            <header className="relative flex h-14 shrink-0 items-center justify-center px-4">
                <h2 id="cs2-rewards-title" className="font-inter text-lg leading-6 font-semibold text-[#181818]">
                    {t('title')}
                </h2>
                <button
                    type="button"
                    aria-label={t('close')}
                    onClick={onClose}
                    className="absolute right-4 rounded-full p-1 text-[#181818] transition-colors hover:bg-black/5"
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
                        <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
                    </svg>
                </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto">
                <MyRewards className="pb-6" />
            </div>
        </dialog>
    );
}
