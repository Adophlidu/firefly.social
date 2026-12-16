'use client';

import { useNativeApp } from '@dimensiondev/campaign/bridge/useNativeApp';
import { cn } from '@dimensiondev/utils/cn';
import { useLocale, useTranslations } from 'next-intl';
import { memo } from 'react';
import { useAsyncFn } from 'react-use';
import { toast } from 'sonner';

import { openRewardHistory } from '#/app/cs2/helpers/navigation.js';
import { useMyRewards } from '#/app/cs2/hooks/useCampaign.js';
import ArrowRightIcon from '#/app/cs2/images/arrow-right.svg';

function formatTotal(value: number) {
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatAmount(value: number) {
    return `$${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

function TotalCard({ total }: { total: number }) {
    const t = useTranslations('cs2.rewards');
    const native = useNativeApp();
    const [{ loading }, open] = useAsyncFn(async () => {
        try {
            await openRewardHistory();
        } catch {
            toast.error(t('openHistoryError'));
        }
    }, [t]);

    return (
        <div className="flex w-full flex-col gap-6 rounded-3xl bg-[radial-gradient(120%_150%_at_50%_100%,#ffb73b_0%,#ff8744_50%,#ff564d_100%)] px-4 py-6">
            <p className="text-sm leading-[21px] font-semibold text-white">{t('total')}</p>
            <div className="flex items-center justify-between">
                <p className="font-poppins text-[32px] leading-10 font-semibold text-white tabular-nums">
                    {formatTotal(total)}
                </p>
                {native || total <= 0 ? null : (
                    <button
                        type="button"
                        aria-label={t('openHistory')}
                        onClick={open}
                        disabled={loading}
                        className="flex size-6 shrink-0 items-center justify-center rounded-xl bg-white disabled:opacity-60"
                    >
                        <ArrowRightIcon width={16} height={16} />
                    </button>
                )}
            </div>
        </div>
    );
}

/** Reward history, opened from the My Rewards button; the light, app-styled screen from Figma. */
export const MyRewards = memo(function MyRewards({ className }: { className?: string }) {
    const t = useTranslations('cs2.rewards');
    const locale = useLocale();
    const rewards = useMyRewards();
    const dateFormat = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
    const clockFormat = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
    // Figma writes `Jul 17 22:32`: date and clock with no separator between them.
    const formatTime = (seconds: number) => {
        const date = new Date(seconds * 1000);
        return `${dateFormat.format(date)} ${clockFormat.format(date)}`;
    };

    return (
        <div className={cn('font-inter mx-auto flex w-full max-w-[480px] flex-col gap-4 px-6 pt-3 pb-16', className)}>
            <TotalCard total={rewards.data?.totalAmount ?? 0} />

            <h2 className="text-base leading-6 font-semibold text-[#171717]">{t('history')}</h2>
            {rewards.isLoading ? (
                <p className="py-12 text-center text-sm text-[#a2a2a2]">{t('loading')}</p>
            ) : rewards.data?.items.length ? (
                <ul className="flex flex-col gap-4">
                    {rewards.data.items.map((item) => (
                        <li key={item.id} className="flex flex-col rounded-2xl bg-white p-3">
                            <div className="flex items-center justify-between gap-3">
                                <span className="font-poppins text-2xl leading-8 font-semibold text-[#181818]">
                                    {formatAmount(item.amount)}
                                </span>
                                <span className="text-xs leading-4 text-[#a2a2a2]">{formatTime(item.time)}</span>
                            </div>
                            <span className="text-[13px] leading-4 text-[#171717]">{t(`types.${item.type}`)}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="rounded-2xl bg-white px-4 py-12 text-center text-sm whitespace-pre-line text-[#a2a2a2]">
                    {t('empty')}
                </p>
            )}
        </div>
    );
});
