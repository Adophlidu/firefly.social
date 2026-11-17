'use client';

import { useTranslations } from 'next-intl';

export function RoadTitle() {
    const t = useTranslations('cs2.road');

    return (
        <div className="flex flex-col items-center gap-3 text-center">
            <h2 className="font-display text-cs2-red text-5xl leading-none font-medium uppercase sm:text-8xl">
                {t('title')}
            </h2>
            <span className="bg-cs2-text px-3 py-0.5 font-mono text-[11px] font-bold tracking-[0.1em] text-black uppercase">
                {t('subtitle')}
            </span>
        </div>
    );
}
