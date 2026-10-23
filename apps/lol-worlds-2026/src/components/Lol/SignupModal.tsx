'use client';

import { cn } from '@dimensiondev/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useTranslations } from 'next-intl';
import { type ReactNode, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { SIGNUP_DEPOSIT_STEP, SIGNUP_MIN_DEPOSIT, SIGNUP_QUICK_DEPOSITS } from '#/constants/lolConfig.js';
import { formatAmount } from '#/helpers/formatAmount.js';
import { shortenAddress } from '#/helpers/shortenAddress.js';
import { useGlobalData } from '#/hooks/useGlobalData.js';
import { useJoinContest } from '#/hooks/useJoinContest.js';
import { useWalletCashBalance } from '#/hooks/useWalletCashBalance.js';
import { captureJoinSuccess } from '#/providers/telemetry/captureLolEvent.js';

interface SignupModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

/** Rich-text tag for the credits number in `creditsLabel` (design: bold `#dee1fa`). */
function renderCreditsValue(chunks: ReactNode) {
    return <span className="font-space-grotesk font-bold text-[#dee1fa]">{chunks}</span>;
}

/**
 * Signup modal (Figma 报名弹窗, node 88969:331693): Predict-wallet card with
 * cash balance, deposit stepper (backend min/step bounds) with quick presets,
 * contest rules, confirm → join. Registering scores on the user's own
 * Polymarket account — the deposit only locks the points ratio, nothing moves.
 */
export function SignupModal({ open, onOpenChange }: SignupModalProps) {
    const t = useTranslations('lol.signup');
    const { polymarketAddress, minDepositUsd, maxDepositUsd, stepDepositUsd } = useGlobalData();
    // Backend `deposit-rules` is authoritative while loaded; constants are the fallback.
    const minDeposit = minDepositUsd ?? SIGNUP_MIN_DEPOSIT;
    // Valid amounts are min + n·step on the backend's grid.
    const stepUsd = stepDepositUsd ?? SIGNUP_DEPOSIT_STEP;
    const [requestedDeposit, setRequestedDeposit] = useState<number>(minDeposit);

    const balanceQuery = useWalletCashBalance(open);
    const joinMutation = useJoinContest();

    // Reset the stepper whenever the dialog opens (adjust-state-during-render).
    const [wasOpen, setWasOpen] = useState(false);
    if (open && !wasOpen) {
        setWasOpen(true);
        setRequestedDeposit(minDeposit);
    } else if (!open && wasOpen) {
        setWasOpen(false);
    }

    const cash = balanceQuery.data?.cash_balance ?? null;
    const balanceReady = !balanceQuery.isLoading && cash !== null;
    // Backend rule: available pUSD balance must reach the minimum deposit.
    const eligible = balanceReady && cash >= minDeposit;
    const insufficient = balanceReady && !eligible;

    const maxDeposit = useMemo(() => {
        // Wallet cash ceiling, stepped down onto the backend's grid (anchored at min); clamped to its bounds.
        const cashCeiling = balanceReady
            ? Math.max(minDeposit, minDeposit + Math.floor((cash - minDeposit) / stepUsd) * stepUsd)
            : minDeposit;
        const boundsCeiling = maxDepositUsd ?? Number.POSITIVE_INFINITY;
        return Math.max(minDeposit, Math.min(boundsCeiling, cashCeiling));
    }, [balanceReady, cash, minDeposit, stepUsd, maxDepositUsd]);

    // The bounds can move after a pick (deposit rules or the balance load late), so the amount
    // shown and sent is always clamped to the current ones.
    const deposit = Math.min(maxDeposit, Math.max(minDeposit, requestedDeposit));

    const step = (delta: number) => {
        setRequestedDeposit(Math.min(maxDeposit, Math.max(minDeposit, deposit + delta)));
    };

    const handleConfirm = async () => {
        try {
            await joinMutation.mutateAsync(deposit);
            await captureJoinSuccess(deposit);
            toast.success(t('successToast'));
            onOpenChange(false);
        } catch {
            toast.error(t('errorToast'));
        }
    };

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgba(5,8,18,0.75)] backdrop-blur-[2px]" />
                <Dialog.Content
                    aria-describedby={undefined}
                    className="fixed top-0 right-0 bottom-0 left-0 z-50 flex w-full flex-col gap-4 overflow-y-auto rounded-none border-[transparent] bg-[#1b1f30] p-4 shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] focus:outline-none sm:top-1/2 sm:right-auto sm:bottom-auto sm:left-1/2 sm:max-h-[calc(100svh-32px)] sm:w-[min(640px,calc(100vw-32px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[8px] sm:border-[rgba(68,70,87,0.3)] sm:p-[25px]"
                >
                    {/* Header */}
                    <div className="flex items-start justify-between gap-4 border-b border-[rgba(68,70,87,0.3)] pb-[9px]">
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1">
                                <span className="size-2 shrink-0 rounded-full bg-[#00dbe9]" />
                                <span className="font-space-grotesk rounded-[2px] bg-[#2547ff] px-1 py-[2px] text-[10px] leading-[12px] font-bold tracking-[1.4px] text-[#d9dcff] uppercase">
                                    LOL WORLDS 2026
                                </span>
                            </div>
                            <Dialog.Title className="text-[32px] leading-9 font-medium tracking-[0.8px] text-[#dee1fa] uppercase">
                                {t('title')}
                            </Dialog.Title>
                        </div>
                        <Dialog.Close asChild>
                            <button
                                type="button"
                                aria-label={t('close')}
                                className="rounded-[2px] p-1 text-[#c4c5da] transition-colors hover:text-[#dee1fa]"
                            >
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                                    <path
                                        d="M1.4 14L0 12.6L5.6 7L0 1.4L1.4 0L7 5.6L12.6 0L14 1.4L8.4 7L14 12.6L12.6 14L7 8.4L1.4 14"
                                        fill="currentColor"
                                    />
                                </svg>
                            </button>
                        </Dialog.Close>
                    </div>

                    {/* Predict wallet */}
                    <div className="flex items-center justify-between gap-4 rounded-[4px] border border-[rgba(68,70,87,0.2)] bg-[#171b2c] p-[9px]">
                        <div className="flex min-w-0 items-center gap-2">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-[4px] bg-[#25293b]">
                                <svg width="17.42" height="16.5" viewBox="0 0 17.4167 16.5" fill="none" aria-hidden>
                                    <path
                                        d="M1.83333 14.6667V1.83333C1.83333 1.83333 1.83333 2.17326 1.83333 2.85313C1.83333 3.53299 1.83333 4.41528 1.83333 5.5V11C1.83333 12.0847 1.83333 12.967 1.83333 13.6469C1.83333 14.3267 1.83333 14.6667 1.83333 14.6667M1.83333 16.5C1.32917 16.5 0.897569 16.3205 0.538542 15.9615C0.179514 15.6024 0 15.1708 0 14.6667V1.83333C0 1.32917 0.179514 0.897569 0.538542 0.538542C0.897569 0.179514 1.32917 0 1.83333 0H14.6667C15.1708 0 15.6024 0.179514 15.9615 0.538542C16.3205 0.897569 16.5 1.32917 16.5 1.83333V4.125H14.6667V1.83333H1.83333V14.6667H14.6667V12.375H16.5V14.6667C16.5 15.1708 16.3205 15.6024 15.9615 15.9615C15.6024 16.3205 15.1708 16.5 14.6667 16.5H1.83333M9.16667 12.8333C8.6625 12.8333 8.2309 12.6538 7.87187 12.2948C7.51285 11.9358 7.33333 11.5042 7.33333 11V5.5C7.33333 4.99583 7.51285 4.56424 7.87187 4.20521C8.2309 3.84618 8.6625 3.66667 9.16667 3.66667H15.5833C16.0875 3.66667 16.5191 3.84618 16.8781 4.20521C17.2372 4.56424 17.4167 4.99583 17.4167 5.5V11C17.4167 11.5042 17.2372 11.9358 16.8781 12.2948C16.5191 12.6538 16.0875 12.8333 15.5833 12.8333H9.16667M15.5833 11V5.5H9.16667V11H15.5833M11.9167 9.625C12.2986 9.625 12.6233 9.49132 12.8906 9.22396C13.158 8.9566 13.2917 8.63194 13.2917 8.25C13.2917 7.86806 13.158 7.5434 12.8906 7.27604C12.6233 7.00868 12.2986 6.875 11.9167 6.875C11.5347 6.875 11.2101 7.00868 10.9427 7.27604C10.6753 7.5434 10.5417 7.86806 10.5417 8.25C10.5417 8.63194 10.6753 8.9566 10.9427 9.22396C11.2101 9.49132 11.5347 9.625 11.9167 9.625"
                                        fill="#bbc3ff"
                                    />
                                </svg>
                            </div>
                            <div className="flex min-w-0 flex-col gap-[2px]">
                                <div className="flex items-center gap-1">
                                    <span className="font-space-grotesk truncate text-[10px] leading-[12px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                                        {t('walletLabel')}
                                    </span>
                                    {insufficient ? null : (
                                        <span className="shrink-0 rounded-[2px] bg-[#006d74] px-1 py-[2px] text-[10px] leading-[12px] font-medium tracking-[1.4px] text-[#5df2ff] uppercase">
                                            {t('depositBadge')}
                                        </span>
                                    )}
                                </div>
                                <span className="font-space-grotesk truncate text-[16px] leading-[22px] font-semibold tracking-[0.32px] text-[#dee1fa]">
                                    {polymarketAddress ? shortenAddress(polymarketAddress) : '—'}
                                </span>
                            </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-[2px]">
                            <span className="font-space-grotesk text-[10px] leading-[12px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                                {t('balanceLabel')}
                            </span>
                            {balanceQuery.isLoading ? (
                                <span className="h-6 w-20 animate-pulse rounded-[2px] bg-white/10" />
                            ) : balanceReady ? (
                                <span
                                    className={cn(
                                        'font-space-grotesk text-[18px] leading-[24px] font-bold tracking-[0.18px]',
                                        eligible ? 'text-[#00dbe9]' : 'text-[#ff8f86]',
                                    )}
                                >
                                    ${formatAmount(cash, 2)}
                                </span>
                            ) : (
                                <span className="text-[12px] leading-[18px] text-[#8b8fa8]">
                                    {t('balanceUnavailable')}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Initial capital */}
                    <div className="flex flex-col gap-2 rounded-[8px] border border-[rgba(68,70,87,0.2)] bg-[rgba(9,13,30,0.6)] p-[17px]">
                        <div className="flex items-center justify-between gap-4">
                            <span className="text-[11px] leading-[14px] font-medium tracking-[0.55px] text-[#dee1fa] uppercase">
                                {t('capitalLabel')}
                            </span>
                            <span className="font-space-grotesk text-[10px] leading-[12px] font-bold tracking-[1.4px] text-[#c4c5da]">
                                {t('minThreshold', { min: minDeposit })}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-3 rounded-[4px] border border-[rgba(68,70,87,0.3)] bg-[rgba(37,41,59,0.6)] p-[9px]">
                            <button
                                type="button"
                                onClick={() => step(-stepUsd)}
                                disabled={deposit <= minDeposit}
                                aria-label={t('decrease')}
                                className="font-anton flex size-12 shrink-0 items-center justify-center rounded-[2px] bg-[#303447] text-[22px] leading-[26px] tracking-[1.1px] text-[#dee1fa] transition-colors hover:brightness-110 disabled:opacity-30"
                            >
                                −
                            </button>
                            <div className="flex flex-col items-center gap-[6px]">
                                <div className="flex items-baseline">
                                    <span className="font-anton text-[32px] leading-[36px] tracking-[1.28px] text-[#00dbe9]">
                                        $
                                    </span>
                                    <span className="font-anton text-[44px] leading-[44px] tracking-[-1.1px] text-[#dee1fa]">
                                        {formatAmount(deposit, 0)}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <svg width="10.5" height="11.67" viewBox="0 0 10.5 11.6667" fill="none" aria-hidden>
                                        <path
                                            d="M5.25 11.6667L0 8.75V2.91667L5.25 0L10.5 2.91667V8.75L5.25 11.6667M3.55833 4.22917C3.78194 3.99583 4.03958 3.81597 4.33125 3.68958C4.62292 3.56319 4.92917 3.5 5.25 3.5C5.57083 3.5 5.87708 3.56319 6.16875 3.68958C6.46042 3.81597 6.71806 3.99583 6.94167 4.22917L8.69167 3.25208L5.25 1.34167L1.80833 3.25208L3.55833 4.22917M4.66667 10.0042V8.09375C4.14167 7.95764 3.71875 7.68056 3.39792 7.2625C3.07708 6.84444 2.91667 6.36806 2.91667 5.83333C2.91667 5.72639 2.92153 5.62674 2.93125 5.53438C2.94097 5.44201 2.96042 5.34722 2.98958 5.25L1.16667 4.22917V8.06458L4.66667 10.0042M5.25 7C5.57083 7 5.84549 6.88576 6.07396 6.65729C6.30243 6.42882 6.41667 6.15417 6.41667 5.83333C6.41667 5.5125 6.30243 5.23785 6.07396 5.00938C5.84549 4.7809 5.57083 4.66667 5.25 4.66667C4.92917 4.66667 4.65451 4.7809 4.42604 5.00938C4.19757 5.23785 4.08333 5.5125 4.08333 5.83333C4.08333 6.15417 4.19757 6.42882 4.42604 6.65729C4.65451 6.88576 4.92917 7 5.25 7M5.83333 10.0042L9.33333 8.06458V4.22917L7.51042 5.25C7.53958 5.34722 7.55903 5.44201 7.56875 5.53438C7.57847 5.62674 7.58333 5.72639 7.58333 5.83333C7.58333 6.36806 7.42292 6.84444 7.10208 7.2625C6.78125 7.68056 6.35833 7.95764 5.83333 8.09375V10.0042"
                                            fill="#7df4ff"
                                        />
                                    </svg>
                                    <span className="text-[10px] leading-[12px] font-medium tracking-[1.4px] text-[#7df4ff]">
                                        {t.rich('creditsLabel', {
                                            credits: minDeposit,
                                            value: renderCreditsValue,
                                        })}
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => step(stepUsd)}
                                disabled={deposit >= maxDeposit}
                                aria-label={t('increase')}
                                className="font-anton flex size-12 shrink-0 items-center justify-center rounded-[2px] bg-[#303447] text-[22px] leading-[26px] tracking-[1.1px] text-[#dee1fa] transition-colors hover:brightness-110 disabled:opacity-30"
                            >
                                +
                            </button>
                        </div>

                        {/* Quick presets */}
                        <div className="flex flex-wrap gap-1 pt-1">
                            {SIGNUP_QUICK_DEPOSITS.map((preset) => {
                                const selected = deposit === preset;
                                return (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => setRequestedDeposit(preset)}
                                        disabled={
                                            preset < minDeposit ||
                                            preset > maxDeposit ||
                                            (preset - minDeposit) % stepUsd !== 0
                                        }
                                        aria-pressed={selected}
                                        className={cn(
                                            'min-w-[130px] flex-1 rounded-[2px] border px-[5px] py-[9px] transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40',
                                            selected
                                                ? 'border-[#bbc3ff] bg-[#2547ff]'
                                                : 'border-transparent bg-[#25293b]',
                                        )}
                                    >
                                        <span className="flex flex-col items-center gap-[2px]">
                                            <span
                                                className={cn(
                                                    'font-space-grotesk text-[16px] leading-[22px] font-bold tracking-[0.32px] uppercase',
                                                    selected ? 'text-[#d9dcff]' : 'text-[#dee1fa]',
                                                )}
                                            >
                                                ${formatAmount(preset, 0)}
                                            </span>
                                            <span className="text-[10px] leading-[12px] font-medium tracking-[1.4px] text-[#c4c5da] uppercase">
                                                {t('presetCaption', {
                                                    ratio: `$${formatAmount(preset / minDeposit, 0)}`,
                                                })}
                                            </span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Rules */}
                    <div className="flex flex-col gap-[6px] rounded-[4px] border border-[rgba(68,70,87,0.2)] bg-[rgba(23,27,44,0.7)] p-[9px]">
                        <div className="flex items-center gap-1">
                            <svg width="12" height="12.67" viewBox="0 0 12 12.6667" fill="none" aria-hidden>
                                <path
                                    d="M0 12.6667V11.3333H8V12.6667H0M3.76667 9.43333L0 5.66667L1.4 4.23333L5.2 8L3.76667 9.43333M8 5.2L4.23333 1.4L5.66667 0L9.43333 3.76667L8 5.2M11.0667 12L2.36667 3.3L3.3 2.36667L12 11.0667L11.0667 12"
                                    fill="#bbc3ff"
                                />
                            </svg>
                            <span className="font-space-grotesk text-[10px] leading-[12px] font-bold tracking-[1.4px] text-[#bbc3ff] uppercase">
                                {t('rulesTitle')}
                            </span>
                        </div>
                        <ul className="flex flex-col gap-1 pl-1">
                            {[t('rule1'), t('rule2'), t('rule3')].map((rule) => (
                                <li key={rule} className="flex items-start gap-[6px]">
                                    <span className="mt-[6px] size-[6px] shrink-0 rounded-full bg-[#bbc3ff]" />
                                    <span className="text-[12px] leading-[18px] font-medium text-[#c4c5da]">
                                        {rule}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Footer — mt-auto pins it to the bottom of the full-height mobile sheet */}
                    <div className="mt-auto flex items-center justify-end gap-2 border-t border-[rgba(68,70,87,0.3)] pt-[5px]">
                        <Dialog.Close asChild>
                            <button
                                type="button"
                                className="rounded-[2px] bg-[#25293b] px-6 py-2 text-[13px] leading-4 font-medium tracking-[0.65px] text-[#dee1fa] uppercase transition-colors hover:brightness-110"
                            >
                                {t('later')}
                            </button>
                        </Dialog.Close>
                        <button
                            type="button"
                            onClick={handleConfirm}
                            disabled={!eligible || joinMutation.isPending}
                            className="flex min-w-px flex-1 items-center justify-center gap-1 rounded-[2px] border border-[rgba(187,195,255,0.4)] bg-[#2547ff] px-4 py-[9px] shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)] transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 sm:px-6"
                        >
                            <svg width="18.33" height="17.5" viewBox="0 0 18.3333 17.5" fill="none" aria-hidden>
                                <path
                                    d="M6.33333 17.5L4.75 14.8333L1.75 14.1667L2.04167 11.0833L0 8.75L2.04167 6.41667L1.75 3.33333L4.75 2.66667L6.33333 0L9.16667 1.20833L12 0L13.5833 2.66667L16.5833 3.33333L16.2917 6.41667L18.3333 8.75L16.2917 11.0833L16.5833 14.1667L13.5833 14.8333L12 17.5L9.16667 16.2917L6.33333 17.5M7.04167 15.375L9.16667 14.4583L11.3333 15.375L12.5 13.375L14.7917 12.8333L14.5833 10.5L16.125 8.75L14.5833 6.95833L14.7917 4.625L12.5 4.125L11.2917 2.125L9.16667 3.04167L7 2.125L5.83333 4.125L3.54167 4.625L3.75 6.95833L2.20833 8.75L3.75 10.5L3.54167 12.875L5.83333 13.375L7.04167 15.375M8.29167 11.7083L13 7L11.8333 5.79167L8.29167 9.33333L6.5 7.58333L5.33333 8.75L8.29167 11.7083"
                                    fill="#d9dcff"
                                />
                            </svg>
                            <span className="font-anton text-[14px] leading-[18px] tracking-[0.55px] text-[#d9dcff] uppercase sm:text-[22px] sm:leading-[26px] sm:tracking-[1.1px]">
                                {joinMutation.isPending
                                    ? t('confirming')
                                    : insufficient
                                      ? t('insufficientBalance')
                                      : t('confirm')}
                            </span>
                        </button>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
