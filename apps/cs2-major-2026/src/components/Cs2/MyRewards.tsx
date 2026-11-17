'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useLocale, useTranslations } from 'next-intl';
import { type ComponentType, memo, type SVGProps, useEffect, useRef } from 'react';
import { useAsyncFn } from 'react-use';
import { toast } from 'sonner';

import ArrowRightIcon from '#/assets/arrow-right.svg';
import CloseCircleIcon from '#/assets/close-circle.svg';
import CupIcon from '#/assets/cup.svg';
import InfoCircleIcon from '#/assets/info-circle.svg';
import TickCircleIcon from '#/assets/tick-circle.svg';
import { openRewardHistory } from '#/helpers/navigation.js';
import { useDailyTasks, useMyRewards } from '#/hooks/useCampaign.js';
import { useNativeApp } from '#/hooks/useNativeApp.js';
import type { DailyTask, DailyTaskStatus } from '#/services/polymarket/index.js';

const STATUS: Record<DailyTaskStatus, { key: string; Icon: ComponentType<SVGProps<SVGElement>> }> = {
    0: { key: 'notCompleted', Icon: CloseCircleIcon },
    1: { key: 'completed', Icon: TickCircleIcon },
    2: { key: 'inProgress', Icon: CupIcon },
    3: { key: 'locked', Icon: InfoCircleIcon },
};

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
                {native ? null : (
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

function DailyStrip({ tasks }: { tasks: DailyTask[] }) {
    const t = useTranslations('cs2.rewards.daily');
    const activeRef = useRef<HTMLDivElement>(null);

    // Bring today's card into view; the strip runs for 17 match days.
    useEffect(() => {
        activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }, [tasks]);

    return (
        <div className="flex [scrollbar-width:none] gap-3 overflow-x-auto">
            {tasks.map((task) => {
                const { key, Icon } = STATUS[task.status] ?? STATUS[3];
                const active = task.status === 2;
                return (
                    <div
                        key={task.day_index}
                        ref={active ? activeRef : undefined}
                        className={cn(
                            'flex shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-3',
                            active
                                ? 'h-[90px] min-w-[100px] border-[0.8px] border-[#5e69ff]'
                                : 'min-w-[92px] border-[0.4px] border-[rgba(34,33,47,0.15)] py-2',
                        )}
                    >
                        <Icon width={24} height={24} className="shrink-0" />
                        <div className="flex flex-col items-center">
                            <span className="text-sm leading-5 font-semibold whitespace-nowrap text-[#171717]">
                                {t(key)}
                            </span>
                            <span className="text-[11px] leading-[14px] font-medium text-[rgba(70,70,70,0.8)]">
                                {t('day', { day: task.day_index })}
                            </span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

/** Reward history, opened from the My Rewards button; the light, app-styled screen from Figma. */
export const MyRewards = memo(function MyRewards() {
    const t = useTranslations('cs2.rewards');
    const locale = useLocale();
    const rewards = useMyRewards();
    const tasks = useDailyTasks();
    const dateFormat = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
    const clockFormat = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
    // Figma writes `Jul 17 22:32`: date and clock with no separator between them.
    const formatTime = (seconds: number) => {
        const date = new Date(seconds * 1000);
        return `${dateFormat.format(date)} ${clockFormat.format(date)}`;
    };

    return (
        <div className="font-inter mx-auto flex w-full max-w-[480px] flex-col gap-4 px-6 pt-3 pb-16">
            <TotalCard total={rewards.data?.totalAmount ?? 0} />

            {tasks.data?.length ? (
                <>
                    <h2 className="text-base leading-6 font-semibold text-[#171717]">{t('dailyTitle')}</h2>
                    <div className="rounded-xl bg-white p-4">
                        <DailyStrip tasks={tasks.data} />
                    </div>
                </>
            ) : null}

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
                <p className="rounded-2xl bg-white px-4 py-12 text-center text-sm text-[#a2a2a2]">{t('empty')}</p>
            )}
        </div>
    );
});
