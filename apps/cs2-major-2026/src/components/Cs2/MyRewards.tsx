'use client';

import { useLocale, useTranslations } from 'next-intl';
import { memo } from 'react';

import { formatUsd } from '#/helpers/formatAmount.js';
import { useMyRewards } from '#/hooks/useCampaign.js';

/** Reward history for the campaign, opened from the My Rewards button. */
export const MyRewards = memo(function MyRewards() {
    const t = useTranslations('cs2.rewards');
    const locale = useLocale();
    const { data, isLoading } = useMyRewards();
    const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

    return (
        <div className="flex flex-col gap-6">
            <div className="border-cs2-line border-l-cs2-gold bg-cs2-card flex flex-col gap-2 border border-l-4 p-5">
                <span className="text-cs2-muted font-mono text-xs tracking-[0.1em] uppercase">{t('total')}</span>
                <span className="font-display text-cs2-gold text-4xl font-medium">
                    {formatUsd(data?.totalAmount ?? 0)}
                </span>
            </div>

            <section className="border-cs2-line bg-cs2-panel flex flex-col border">
                <h2 className="border-cs2-line font-display border-b px-5 py-4 text-lg font-medium tracking-[0.1em] text-white uppercase">
                    {t('history')}
                </h2>
                {isLoading ? (
                    <p className="text-cs2-muted py-16 text-center font-mono text-xs">{t('loading')}</p>
                ) : data?.items.length ? (
                    <ul>
                        {data.items.map((item) => (
                            <li
                                key={item.id}
                                className="flex items-center justify-between gap-4 border-t border-[rgba(30,41,59,0.6)] px-5 py-4 first:border-t-0"
                            >
                                <div className="flex min-w-0 flex-col gap-1">
                                    <span className="truncate text-sm font-bold text-white">
                                        {t(`types.${item.type}`)}
                                    </span>
                                    <span className="text-cs2-faint font-mono text-[11px]">
                                        {dateFormat.format(new Date(item.time * 1000))}
                                    </span>
                                </div>
                                <span className="text-cs2-green shrink-0 font-mono text-sm font-bold">
                                    +{formatUsd(item.amount)}
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-cs2-muted px-5 py-16 text-center font-mono text-xs">{t('empty')}</p>
                )}
            </section>
        </div>
    );
});
