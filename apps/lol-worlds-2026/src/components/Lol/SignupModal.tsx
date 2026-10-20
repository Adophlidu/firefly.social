'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { INITIAL_POINTS, SIGNUP_DEPOSIT_STEP, SIGNUP_MIN_DEPOSIT } from '#/constants/lolConfig.js';
import { formatAmount } from '#/helpers/formatAmount.js';
import { useGlobalData } from '#/hooks/useGlobalData.js';
import { useJoinContest } from '#/hooks/useJoinContest.js';
import { useWalletCashBalance } from '#/hooks/useWalletCashBalance.js';
import { captureJoinSuccess } from '#/providers/telemetry/captureLolEvent.js';

interface SignupModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

/**
 * Signup modal (design pending from PM — built to the requirements spec in the
 * page's visual theme): Predict-wallet USDC check (≥ min deposit), ±$100
 * stepper, resulting ratio R = deposit / 100, rules summary, confirm → join.
 * Registering scores on the user's own Polymarket account — the deposit only
 * locks the points ratio, nothing moves.
 */
export function SignupModal({ open, onOpenChange }: SignupModalProps) {
    const t = useTranslations('lol.signup');
    const { minDepositUsd, maxDepositUsd } = useGlobalData();
    // Backend `deposit-rules` is authoritative while loaded; constants are the fallback.
    const minDeposit = minDepositUsd ?? SIGNUP_MIN_DEPOSIT;
    const [deposit, setDeposit] = useState<number>(minDeposit);

    const balanceQuery = useWalletCashBalance(open);
    const joinMutation = useJoinContest();

    // Reset the stepper whenever the dialog opens (adjust-state-during-render).
    const [wasOpen, setWasOpen] = useState(false);
    if (open && !wasOpen) {
        setWasOpen(true);
        setDeposit(minDeposit);
    } else if (!open && wasOpen) {
        setWasOpen(false);
    }

    const cash = balanceQuery.data?.cash_balance ?? null;
    const balanceReady = !balanceQuery.isLoading && cash !== null;
    // Backend rule: available pUSD balance must reach the minimum deposit.
    const eligible = balanceReady && cash >= minDeposit;

    const maxDeposit = useMemo(() => {
        // Wallet cash ceiling, stepped down; clamped to the backend's bounds.
        const cashCeiling = balanceReady
            ? Math.max(minDeposit, Math.floor(cash / SIGNUP_DEPOSIT_STEP) * SIGNUP_DEPOSIT_STEP)
            : minDeposit;
        const boundsCeiling = maxDepositUsd ?? Number.POSITIVE_INFINITY;
        return Math.max(minDeposit, Math.min(boundsCeiling, cashCeiling));
    }, [balanceReady, cash, minDeposit, maxDepositUsd]);

    const ratio = deposit / INITIAL_POINTS;

    const step = (delta: number) => {
        setDeposit((prev) => Math.min(maxDeposit, Math.max(minDeposit, prev + delta)));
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
                <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(480px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[8px] border border-[#303447] bg-[#12162a] p-6 shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.5)] focus:outline-none">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex flex-col gap-1">
                            <Dialog.Title className="font-anton text-[22px] leading-7 tracking-[0.88px] text-[#dee1fa] uppercase">
                                {t('title')}
                            </Dialog.Title>
                            <Dialog.Description className="text-[13px] leading-5 text-[#c4c5da]">
                                {t('subtitle')}
                            </Dialog.Description>
                        </div>
                        <Dialog.Close asChild>
                            <button
                                type="button"
                                aria-label={t('close')}
                                className="rounded-[2px] p-1 text-[#8b8fa8] transition-colors hover:text-[#dee1fa]"
                            >
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                                    <path
                                        d="M2 2l10 10M12 2L2 12"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                    />
                                </svg>
                            </button>
                        </Dialog.Close>
                    </div>

                    {/* Wallet balance */}
                    <div className="mt-5 flex items-center justify-between rounded-[4px] bg-[#1b1f30] px-4 py-3">
                        <span className="font-space-grotesk text-[12px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                            {t('walletCash')}
                        </span>
                        {balanceQuery.isLoading ? (
                            <span className="h-5 w-16 animate-pulse rounded-[2px] bg-white/10" />
                        ) : balanceReady ? (
                            <span
                                className={`font-space-grotesk text-[16px] font-bold ${
                                    eligible ? 'text-[#7df4ff]' : 'text-[#ff8f86]'
                                }`}
                            >
                                ${formatAmount(cash, 2)}
                            </span>
                        ) : (
                            <span className="text-[12px] text-[#8b8fa8]">{t('balanceUnavailable')}</span>
                        )}
                    </div>

                    {balanceReady && !eligible ? (
                        <div className="mt-2 rounded-[4px] border border-[rgba(147,0,10,0.6)] bg-[rgba(147,0,10,0.25)] px-3 py-2 text-[12px] leading-5 text-[#ffdad6]">
                            {t('insufficient', { min: minDeposit })}
                        </div>
                    ) : null}

                    {/* Deposit stepper */}
                    <div className="mt-4 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <span className="font-space-grotesk text-[12px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                                {t('depositLabel')}
                            </span>
                            <span className="font-space-grotesk text-[11px] font-bold tracking-[1.4px] text-[#00dbe9]">
                                {t('ratioValue', { ratio: formatAmount(ratio, 2) })}
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => step(-SIGNUP_DEPOSIT_STEP)}
                                disabled={deposit <= minDeposit}
                                aria-label={t('decrease')}
                                className="font-anton flex size-10 shrink-0 items-center justify-center rounded-[2px] bg-[#25293b] text-[18px] text-[#dee1fa] transition-colors hover:bg-[#2b3044] disabled:opacity-30"
                            >
                                −
                            </button>
                            <div className="flex flex-1 items-baseline justify-center gap-2">
                                <span className="font-anton text-[32px] leading-9 tracking-[-0.8px] text-[#dee1fa]">
                                    ${formatAmount(deposit, 0)}
                                </span>
                                <span className="text-[13px] text-[#c4c5da]">USDC</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => step(SIGNUP_DEPOSIT_STEP)}
                                disabled={deposit >= maxDeposit}
                                aria-label={t('increase')}
                                className="font-anton flex size-10 shrink-0 items-center justify-center rounded-[2px] bg-[#25293b] text-[18px] text-[#dee1fa] transition-colors hover:bg-[#2b3044] disabled:opacity-30"
                            >
                                +
                            </button>
                        </div>
                        <span className="text-[11px] leading-4 text-[#8b8fa8]">
                            {t('stepperHint', {
                                min: minDeposit,
                                step: SIGNUP_DEPOSIT_STEP,
                                points: INITIAL_POINTS,
                            })}
                        </span>
                    </div>

                    {/* Rules */}
                    <ul className="mt-4 flex flex-col gap-[6px] rounded-[4px] bg-[#1b1f30] px-4 py-3">
                        {[t('rule1'), t('rule2'), t('rule3')].map((rule) => (
                            <li key={rule} className="flex items-start gap-2">
                                <span className="mt-[7px] size-1 shrink-0 rounded-full bg-[#00dbe9]" />
                                <span className="text-[12px] leading-[18px] text-[#c4c5da]">{rule}</span>
                            </li>
                        ))}
                    </ul>

                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={!eligible || deposit < minDeposit || joinMutation.isPending}
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-[2px] bg-[#2547ff] py-[10px] text-[15px] font-medium tracking-[1.1px] text-[#d9dcff] uppercase transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {joinMutation.isPending ? t('confirming') : t('confirm')}
                    </button>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
