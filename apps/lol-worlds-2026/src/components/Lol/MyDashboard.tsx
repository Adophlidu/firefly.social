'use client';

import { useTranslations } from 'next-intl';
import { memo, type ReactNode } from 'react';
import { toast } from 'sonner';

import { LolAvatar } from '#/components/Lol/Avatar.js';
import { SectionHeader } from '#/components/Lol/SectionHeader.js';
import { formatAmount, formatSignedUsd } from '#/helpers/formatAmount.js';
import { openBetWithdraw } from '#/helpers/openBetWithdraw.js';
import { openLolCategory } from '#/helpers/openLolCategory.js';
import { openPredictionAccount } from '#/helpers/openPredictionAccount.js';
import { shortenAddress } from '#/helpers/shortenAddress.js';
import { useAccountProfile } from '#/hooks/useAccountProfile.js';
import { useContestProfile } from '#/hooks/useContestProfile.js';
import { useGlobalData } from '#/hooks/useGlobalData.js';
import { useLogin, useLoginState } from '#/hooks/useLogin.js';
import { captureClimbClick, captureRedirectClick } from '#/providers/telemetry/captureLolEvent.js';

function KpiCard({ children, className = '' }: { children: ReactNode; className?: string }) {
    return (
        <div className={`flex flex-col gap-2 overflow-hidden rounded-[4px] bg-[#1b1f30] p-4 ${className}`}>
            {children}
        </div>
    );
}

function KpiLabel({ children }: { children: React.ReactNode }) {
    return (
        <span className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
            {children}
        </span>
    );
}

function DashboardSkeleton() {
    return (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-[129px] animate-pulse rounded-[4px] bg-[#1b1f30]" />
            ))}
        </div>
    );
}

interface MyDashboardProps {
    onSignup: () => void;
}

export const MyDashboard = memo(function MyDashboard({ onSignup }: MyDashboardProps) {
    const t = useTranslations('lol.dashboard');
    const tCta = useTranslations('lol.cta');
    const loginState = useLoginState();
    const [, triggerLogin] = useLogin();
    const { profile, isLoading } = useContestProfile();
    const accountProfile = useAccountProfile();
    const { polymarketAddress } = useGlobalData();

    const isLoggedIn = !!loginState.data;
    const isResolving = isLoading || (isLoggedIn && profile === undefined && isLoading);

    const handleMyPositions = async () => {
        await captureRedirectClick('my_positions');

        try {
            await openPredictionAccount();
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    const handleWithdraw = async () => {
        await captureRedirectClick('withdraw');

        try {
            await openBetWithdraw();
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    const handleClimb = async () => {
        await captureClimbClick('dashboard');
        await openLolCategory();
    };

    // Contest funds live in the user's own Polymarket account — withdrawing is
    // the regular wallet flow, available to every joined entry.
    const canWithdraw = isLoggedIn && !!profile?.joined;

    const header = (
        <SectionHeader
            title={t('title')}
            right={
                isLoggedIn && profile?.joined ? (
                    <div className="flex items-center gap-2">
                        {canWithdraw ? (
                            <button
                                type="button"
                                onClick={handleWithdraw}
                                className="flex items-center gap-[6px] rounded-[2px] bg-[#25293b] px-4 py-[6px] transition-transform hover:scale-[1.02] active:scale-[0.98]"
                            >
                                <svg width="12" height="13" viewBox="0 0 12 13" fill="none" aria-hidden>
                                    <path
                                        d="M6 1.5v7M6 1.5L3 4.5M6 1.5l3 3M1.5 8.5v2a1 1 0 001 1h7a1 1 0 001-1v-2"
                                        stroke="#dee1fa"
                                        strokeWidth="1.2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                                <span className="text-[12px] font-medium tracking-[0.65px] text-[#dee1fa] uppercase sm:text-[13px]">
                                    {t('withdraw')}
                                </span>
                            </button>
                        ) : null}
                        <button
                            type="button"
                            onClick={handleMyPositions}
                            className="flex items-center gap-[6px] rounded-[2px] bg-[#2547ff] px-4 py-[6px] transition-transform hover:scale-[1.02] active:scale-[0.98]"
                        >
                            <svg width="12" height="13" viewBox="0 0 12 13" fill="none" aria-hidden>
                                <rect x="0.5" y="0.5" width="4" height="4" stroke="#dee1fa" />
                                <rect x="7.5" y="0.5" width="4" height="4" stroke="#dee1fa" />
                                <rect x="0.5" y="7.5" width="4" height="4" stroke="#dee1fa" />
                                <rect x="7.5" y="7.5" width="4" height="4" fill="#00dbe9" stroke="#00dbe9" />
                            </svg>
                            <span className="text-[12px] font-medium tracking-[0.65px] text-[#dee1fa] uppercase sm:text-[13px]">
                                {t('myPositions')}
                            </span>
                        </button>
                    </div>
                ) : null
            }
        />
    );

    // Logged out — one wide login CTA card.
    if (!isLoggedIn) {
        return (
            <section className="flex w-full flex-col gap-4">
                {header}
                <button
                    type="button"
                    onClick={() => void triggerLogin()}
                    className="flex flex-col items-start gap-2 rounded-[4px] bg-[#1b1f30] p-6 text-left transition-colors hover:bg-[#20243a]"
                >
                    <span className="font-space-grotesk text-[13px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                        {t('loginTitle')}
                    </span>
                    <span className="text-[15px] leading-6 text-[#dee1fa]">{t('loginCopy')}</span>
                    <span className="mt-1 rounded-[2px] bg-[#2547ff] px-4 py-[6px] text-[12px] font-medium tracking-[0.65px] text-[#d9dcff] uppercase">
                        {tCta('login')}
                    </span>
                </button>
            </section>
        );
    }

    // Joined-but-resolving (or logged-in skeleton) state.
    if (isResolving) {
        return (
            <section className="flex w-full flex-col gap-4">
                {header}
                <DashboardSkeleton />
            </section>
        );
    }

    // Resolved, not joined — one wide signup CTA card.
    if (!profile?.joined) {
        return (
            <section className="flex w-full flex-col gap-4">
                {header}
                <button
                    type="button"
                    onClick={onSignup}
                    className="flex flex-col items-start gap-2 rounded-[4px] bg-[#1b1f30] p-6 text-left transition-colors hover:bg-[#20243a]"
                >
                    <span className="font-space-grotesk text-[13px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                        {t('signupTitle')}
                    </span>
                    <span className="text-[15px] leading-6 text-[#dee1fa]">{t('signupCopy')}</span>
                    <span className="mt-1 rounded-[2px] bg-[#2547ff] px-4 py-[6px] text-[12px] font-medium tracking-[0.65px] text-[#d9dcff] uppercase">
                        {tCta('join')}
                    </span>
                </button>
            </section>
        );
    }

    // Joined — the 4-card KPI bento.
    const eliminated = profile.status === 'eliminated';
    const closed = profile.status === 'closed' || profile.status === 'pending';
    const availablePoints = profile.availablePoints;
    const availableRatio =
        profile.currentPoints > 0 ? Math.min(100, (availablePoints / profile.currentPoints) * 100) : 0;
    const nickname = accountProfile.data?.nickname ?? t('defaultNickname');
    const avatarFallback = accountProfile.data?.avatar.fallback ?? nickname.charAt(0).toUpperCase();
    const walletLabel = profile.depositAddress || polymarketAddress;

    return (
        <section className="flex w-full flex-col gap-4">
            {header}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {/* My Profile */}
                <KpiCard>
                    <div className="flex w-full items-center justify-between">
                        <KpiLabel>{t('profileLabel')}</KpiLabel>
                        {eliminated ? (
                            <span className="flex items-center gap-1 rounded-[2px] bg-[#93000a] px-1 py-[2px]">
                                <span className="size-[6px] rounded-full bg-[#ffb4ab]" />
                                <span className="text-[10px] font-medium tracking-[1.4px] text-[#ffdad6] uppercase">
                                    {t('statusEliminated')}
                                </span>
                            </span>
                        ) : closed ? (
                            <span className="flex items-center gap-1 rounded-[2px] bg-[#303447] px-1 py-[2px]">
                                <span className="size-[6px] rounded-full bg-[#8b8fa8]" />
                                <span className="text-[10px] font-medium tracking-[1.4px] text-[#c4c5da] uppercase">
                                    {profile.status === 'pending' ? t('statusPending') : t('statusClosed')}
                                </span>
                            </span>
                        ) : (
                            <span className="flex items-center gap-1 rounded-[2px] bg-[#006d74] px-1 py-[2px]">
                                <span className="size-[6px] rounded-full bg-[#00dbe9]" />
                                <span className="text-[10px] font-medium tracking-[1.4px] text-[#5df2ff] uppercase">
                                    {t('statusActive')}
                                </span>
                            </span>
                        )}
                    </div>
                    <div className="flex w-full items-center gap-2">
                        <LolAvatar
                            url={accountProfile.data?.avatar.url || null}
                            fallback={avatarFallback}
                            size={48}
                            className="!bg-[#25293b]"
                        />
                        <div className="flex min-w-0 flex-col">
                            <span className="truncate text-[16px] leading-6 font-bold tracking-[0.18px] text-[#dee1fa] sm:text-[18px]">
                                {nickname}
                            </span>
                            <span className="font-space-grotesk text-[12px] leading-[18px] text-[#c4c5da]">
                                {t('walletLabel')}: {walletLabel ? shortenAddress(walletLabel) : '—'}
                            </span>
                        </div>
                    </div>
                    <div className="w-full pt-1">
                        <span className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#c4c5da]">
                            {t('initialPrincipal')}:{' '}
                            <span className="text-[#7df4ff]">${formatAmount(profile.initialDeposit, 2)}</span>
                        </span>
                    </div>
                </KpiCard>

                {/* Available points */}
                <KpiCard>
                    <div className="flex w-full items-center justify-between">
                        <KpiLabel>{t('pointsLabel')}</KpiLabel>
                        <span className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#00dbe9]">
                            {t('ratioValue', { ratio: formatAmount(profile.pointRatio, 2) })}
                        </span>
                    </div>
                    <div className="flex w-full flex-col">
                        <p className="flex items-end gap-[5px]">
                            <span className="font-anton text-[32px] leading-9 tracking-[-0.8px] text-[#7df4ff]">
                                {formatAmount(availablePoints, 0)}
                            </span>
                            <span className="pb-[3px] text-[14px] leading-[22px] text-[#c4c5da]">
                                {t('pointsUnit')}
                            </span>
                        </p>
                        <span className="text-[12px] leading-[18px] text-[#c4c5da]">
                            {t('totalPoints', { total: formatAmount(profile.currentPoints, 0) })}
                        </span>
                    </div>
                    <div className="h-[6px] w-full overflow-hidden rounded-[2px] bg-[#090d1e]">
                        <div className="h-full bg-[#00dbe9]" style={{ width: `${availableRatio}%` }} />
                    </div>
                </KpiCard>

                {/* Current PnL */}
                <KpiCard>
                    <div className="flex w-full items-center justify-between">
                        <KpiLabel>{t('pnlLabel')}</KpiLabel>
                        <span className="font-space-grotesk rounded-[2px] bg-[#2547ff] px-1 py-[2px] text-[10px] font-bold tracking-[1.4px] text-[#d9dcff] uppercase">
                            {profile.pnlPercent >= 0 ? '+' : ''}
                            {formatAmount(profile.pnlPercent, 1)}%
                        </span>
                    </div>
                    <div className="flex h-[38px] w-full items-center justify-start">
                        <p className="flex items-end gap-[5px]">
                            <span className="font-anton text-[32px] leading-9 tracking-[-0.8px] text-[#dee1fa]">
                                {formatSignedUsd(profile.pnlUsd, 2)}
                            </span>
                            <span className="pb-[3px] text-[14px] leading-[22px] text-[#00dbe9]">USDC</span>
                        </p>
                    </div>
                    <div className="w-full">
                        <span className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#c4c5da]">
                            {t('winRate')}:{' '}
                            <span className="text-[#dee1fa]">{formatAmount(profile.winningPercent, 1)}%</span>
                        </span>
                    </div>
                </KpiCard>

                {/* Current rank */}
                <KpiCard className="gap-[18px]">
                    <div className="w-full">
                        <KpiLabel>{t('rankLabel')}</KpiLabel>
                    </div>
                    <p className="font-anton text-[32px] leading-9 tracking-[-0.8px] text-[#bbc3ff]">
                        {profile.rank ? `#${profile.rank}` : '-'}
                    </p>
                    <div className="flex w-full items-center justify-between">
                        {eliminated ? (
                            <span className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#c4c5da]">
                                {t('eliminatedNote')}
                            </span>
                        ) : (
                            <span className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#c4c5da]">
                                {profile.rankGap !== null && profile.rank
                                    ? t('rankGap', {
                                          rank: formatAmount(profile.rank - 1, 0),
                                          gap: formatAmount(profile.rankGap, 1),
                                      })
                                    : t('rankTop')}
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={handleClimb}
                            className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#bbc3ff] transition-colors hover:text-[#00dbe9]"
                        >
                            {t('climb')} &gt;
                        </button>
                    </div>
                </KpiCard>
            </div>
        </section>
    );
});
