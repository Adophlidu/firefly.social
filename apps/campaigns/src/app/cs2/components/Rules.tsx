'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { SectionTitle } from '#/app/cs2/components/SectionTitle.js';

const CARDS = [
    {
        key: 'daily',
        border: 'border-l-cs2-red',
        tag: 'text-cs2-red',
        chip: 'border-[rgba(153,27,27,0.4)] bg-[rgba(69,10,10,0.6)] text-cs2-red-soft',
    },
    {
        key: 'leaderboard',
        border: 'border-l-cs2-gold',
        tag: 'text-cs2-gold',
        chip: 'border-[rgba(146,64,14,0.4)] bg-[rgba(69,26,3,0.6)] text-cs2-amber',
    },
] as const;

export const Rules = memo(function Rules() {
    const t = useTranslations('cs2.rules');

    return (
        <section className="border-cs2-line bg-cs2-panel flex flex-col gap-6 border p-5 sm:p-8">
            <div className="border-cs2-line border-b pb-4">
                <SectionTitle>{t('title')}</SectionTitle>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
                {CARDS.map((card) => (
                    <article
                        key={card.key}
                        className={cn(
                            'border-cs2-line bg-cs2-card flex flex-col gap-3 border border-l-4 p-5',
                            card.border,
                        )}
                    >
                        <div className="flex items-center justify-between gap-3">
                            <span className={cn('font-mono text-xs font-bold tracking-[0.05em]', card.tag)}>
                                {t(`${card.key}.tag`)}
                            </span>
                            <span className={cn('border px-2 py-0.5 font-mono text-[11px]', card.chip)}>
                                {t(`${card.key}.prize`)}
                            </span>
                        </div>
                        <h3 className="font-display text-lg font-medium tracking-[0.025em] text-white uppercase">
                            {t(`${card.key}.title`)}
                        </h3>
                        <p className="text-cs2-muted text-sm leading-5">{t(`${card.key}.copy`)}</p>
                    </article>
                ))}
            </div>
            <p className="text-cs2-gold font-mono text-xs leading-4 font-bold tracking-[0.1em]">{t('eligibility')}</p>
        </section>
    );
});
