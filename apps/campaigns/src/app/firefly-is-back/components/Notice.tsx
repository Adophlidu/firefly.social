'use client';

import { BackBar } from '@dimensiondev/campaign/components/BackBar';
import { WarningTriangleIcon } from '@dimensiondev/icons/WarningTriangleIcon';
import { useTranslations } from 'next-intl';
import { memo, type ReactNode } from 'react';

import { LanguageSwitcher } from '#/app/firefly-is-back/components/LanguageSwitcher.js';
import { Section } from '#/app/firefly-is-back/components/Section.js';

const ROTATED_ACCOUNTS = ['token', 'predict', 'perps'] as const;

const renderSemibold = (chunks: ReactNode) => <strong className="font-semibold">{chunks}</strong>;
const renderBold = (chunks: ReactNode) => <strong>{chunks}</strong>;

export const Notice = memo(function Notice() {
    const t = useTranslations();

    return (
        <div className="min-h-svh bg-linear-to-b from-[#005c55]/12 to-[#005c55]/0">
            <BackBar label={t('back')} className="bg-white/80 backdrop-blur-md" />
            <main className="mx-auto flex w-full max-w-[896px] flex-col gap-8 px-5 pt-2 pb-8 sm:px-6 sm:py-12">
                <header className="border-line text-ink-muted flex flex-col gap-2 border-b pb-6 leading-[26px]">
                    <div className="flex flex-col gap-4 sm:flex-row-reverse sm:items-center sm:justify-between">
                        <LanguageSwitcher />
                        <h1 className="font-display text-ink text-[40px] leading-[46px] font-bold tracking-[-1px] sm:text-[52px] sm:leading-[58px]">
                            {t('heading')}
                        </h1>
                    </div>
                    <p>{t('intro')}</p>
                </header>

                <Section title={t('addressUpdate.title')} badge={t('addressUpdate.badge')}>
                    <div className="border-notice/30 bg-notice/10 flex w-full flex-col gap-4 rounded-xl border-2 p-4 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] sm:p-6">
                        <div className="flex items-start gap-3 sm:gap-4">
                            <WarningTriangleIcon aria-hidden className="size-7 shrink-0" />
                            <p className="min-w-0 flex-1 leading-[26px]">
                                {t.rich('addressUpdate.body', { strong: renderSemibold })}
                            </p>
                        </div>
                        <ul className="border-notice-line/20 flex flex-wrap justify-center gap-2 border-t pt-2">
                            {ROTATED_ACCOUNTS.map((account) => (
                                <li
                                    key={account}
                                    className="border-line rounded-full border bg-white px-4 py-1 text-xs leading-4 font-semibold tracking-[0.3px]"
                                >
                                    {t(`addressUpdate.accounts.${account}`)}
                                </li>
                            ))}
                        </ul>
                    </div>
                </Section>

                <Section title={t('compensation.title')} badge={t('compensation.badge')}>
                    <p className="text-ink-muted leading-[22px] [&:lang(ja)]:leading-[26px] [&:lang(ko)]:leading-[26px] [&:lang(zh)]:leading-[26px]">
                        {t.rich('compensation.body', { strong: renderBold })}
                    </p>
                </Section>
            </main>
        </div>
    );
});
