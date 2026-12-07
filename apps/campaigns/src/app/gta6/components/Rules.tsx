'use client';

import { useTranslations } from 'next-intl';
import { type CSSProperties, memo, type ReactNode } from 'react';

import RulesIcon from '#/app/gta6/images/rules.svg';

const renderAmount = (chunks: ReactNode) => <span className="text-[#00f0ff]">{chunks}</span>;
const renderPrize = (chunks: ReactNode) => <span className="text-[#ffd23f]">{chunks}</span>;

export const Rules = memo(function Rules({ endTime }: { endTime: number }) {
    const t = useTranslations('rules');
    // 2026-11-26 15:00, in UTC
    const formattedEndTime = new Date(endTime).toISOString().slice(0, 16).replace('T', ' ');

    return (
        <section
            className="gta6-rise-in flex w-full flex-col gap-3"
            style={{ '--gta6-delay': '200ms' } as CSSProperties}
        >
            <div className="flex items-center gap-2">
                <RulesIcon aria-hidden className="size-5 shrink-0" />
                <h2 className="font-chivo text-[24px] leading-[30px] font-bold tracking-[0.6px] text-white max-md:text-[20px]">
                    {t('title')}
                </h2>
            </div>

            <div className="relative flex w-full flex-col gap-3 overflow-hidden rounded-[20px] border border-[rgba(255,42,133,0.4)] bg-[#1d1636] p-6 shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)] max-md:p-4">
                <div
                    aria-hidden
                    className="gta6-corner-glow absolute right-[-40px] bottom-[-40px] size-[176px] rounded-full bg-[rgba(255,42,133,0.1)] blur-3xl"
                />

                <div className="relative flex">
                    <span className="font-outfit rounded-[12px] border border-[rgba(255,210,63,0.3)] bg-[rgba(255,210,63,0.2)] px-2.5 py-0.5 text-[11px] leading-4 font-bold text-[#ffd23f]">
                        {t('duration', { endTime: formattedEndTime })}
                    </span>
                </div>

                <p className="relative text-[18px] leading-[29.25px] font-medium text-white max-md:text-[15px] max-md:leading-6">
                    {t.rich('body', { amount: renderAmount, prize: renderPrize })}
                </p>

                <ul className="relative flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-[18px] font-medium text-[#94a3b8]">
                    <li>{t('finalResults')}</li>
                    <li>{t('washTrading')}</li>
                </ul>
            </div>
        </section>
    );
});
