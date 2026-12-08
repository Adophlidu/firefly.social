'use client';

import { useNativeApp } from '@dimensiondev/campaign/bridge/useNativeApp';
import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo, type ReactNode } from 'react';
import { toast } from 'sonner';

import { openFireflyPage } from '#/app/lol-worlds/campaign.js';
import { LolAvatar } from '#/app/lol-worlds/components/Avatar.js';
import { SectionHeader } from '#/app/lol-worlds/components/SectionHeader.js';
import { LOL_CATEGORY_PATH } from '#/app/lol-worlds/constants/lolConfig.js';
import { formatAmount, formatSignedUsd } from '#/app/lol-worlds/helpers/formatAmount.js';
import { openMyPositions } from '#/app/lol-worlds/helpers/openMyPositions.js';
import { shortenAddress } from '#/app/lol-worlds/helpers/shortenAddress.js';
import { useAccountProfile, useLoginState } from '#/app/lol-worlds/hooks/campaignHooks.js';
import { useContestProfile } from '#/app/lol-worlds/hooks/useContestProfile.js';
import { useGlobalData } from '#/app/lol-worlds/hooks/useGlobalData.js';
import { captureClimbClick, captureRedirectClick } from '#/app/lol-worlds/telemetry/captureLolEvent.js';

function KpiCard({ children, className = '' }: { children: ReactNode; className?: string }) {
    return (
        <div className={cn('flex flex-col gap-2 overflow-hidden rounded-[4px] bg-[#1b1f30] p-4', className)}>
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

export const MyDashboard = memo(function MyDashboard() {
    const t = useTranslations('lol.dashboard');
    const loginState = useLoginState();
    const { profile, isLoading } = useContestProfile();
    const accountProfile = useAccountProfile();
    const { polymarketAddress } = useGlobalData();
    const isNativeApp = useNativeApp();

    const isLoggedIn = !!loginState.data;

    const handleMyPositions = async () => {
        await captureRedirectClick('my_positions');

        try {
            // Same address the wallet label shows; throws when neither is set yet.
            const address = profile?.depositAddress || polymarketAddress;
            if (!address) throw new Error('PROFILE_ADDRESS_REQUIRED');
            await openMyPositions(address);
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    const handleClimb = async () => {
        await captureClimbClick('dashboard');

        try {
            await openFireflyPage(LOL_CATEGORY_PATH);
        } catch {
            toast.error(t('bridgeError'));
        }
    };

    const header = (
        <SectionHeader
            title={t('title')}
            right={
                isLoggedIn && profile?.joined ? (
                    <button
                        type="button"
                        onClick={handleMyPositions}
                        className="flex items-center gap-[6px] rounded-[2px] bg-[#2547ff] px-4 py-[6px] transition-transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                        <svg
                            width="12"
                            height="13.3333"
                            viewBox="0 0 12 13.3333"
                            fill="none"
                            aria-hidden
                            className="shrink-0"
                        >
                            <path
                                d="M2 13.3333C1.44444 13.3333 0.972222 13.1389 0.583333 12.75C0.194444 12.3611 0 11.8889 0 11.3333V9.33333H2V0L3 1L4 0L5 1L6 0L7 1L8 0L9 1L10 0L11 1L12 0V11.3333C12 11.8889 11.8056 12.3611 11.4167 12.75C11.0278 13.1389 10.5556 13.3333 10 13.3333H2V13.3333M10 12C10.1889 12 10.3472 11.9361 10.475 11.8083C10.6028 11.6806 10.6667 11.5222 10.6667 11.3333V2H3.33333V9.33333H9.33333V11.3333C9.33333 11.5222 9.39722 11.6806 9.525 11.8083C9.65278 11.9361 9.81111 12 10 12V12M4 4.66667V3.33333H8V4.66667H4V4.66667M4 6.66667V5.33333H8V6.66667H4V6.66667M9.33333 4.66667C9.14444 4.66667 8.98611 4.60278 8.85833 4.475C8.73056 4.34722 8.66667 4.18889 8.66667 4C8.66667 3.81111 8.73056 3.65278 8.85833 3.525C8.98611 3.39722 9.14444 3.33333 9.33333 3.33333C9.52222 3.33333 9.68056 3.39722 9.80833 3.525C9.93611 3.65278 10 3.81111 10 4C10 4.18889 9.93611 4.34722 9.80833 4.475C9.68056 4.60278 9.52222 4.66667 9.33333 4.66667V4.66667M9.33333 6.66667C9.14444 6.66667 8.98611 6.60278 8.85833 6.475C8.73056 6.34722 8.66667 6.18889 8.66667 6C8.66667 5.81111 8.73056 5.65278 8.85833 5.525C8.98611 5.39722 9.14444 5.33333 9.33333 5.33333C9.52222 5.33333 9.68056 5.39722 9.80833 5.525C9.93611 5.65278 10 5.81111 10 6C10 6.18889 9.93611 6.34722 9.80833 6.475C9.68056 6.60278 9.52222 6.66667 9.33333 6.66667V6.66667M2 12H8V10.6667H1.33333V11.3333C1.33333 11.5222 1.39722 11.6806 1.525 11.8083C1.65278 11.9361 1.81111 12 2 12V12M1.33333 12C1.33333 12 1.33333 11.9361 1.33333 11.8083C1.33333 11.6806 1.33333 11.5222 1.33333 11.3333V10.6667V10.6667V12V12V12"
                                fill="#dee1fa"
                            />
                        </svg>
                        <span className="text-[12px] font-medium tracking-[0.65px] text-[#dee1fa] uppercase sm:text-[13px]">
                            {t('myPositions')}
                        </span>
                    </button>
                ) : null
            }
        />
    );

    // Logged out — the whole dashboard section stays hidden.
    if (!isLoggedIn) return null;

    // Joined-but-resolving (or logged-in skeleton) state.
    if (isLoading) {
        return (
            <section className="flex w-full flex-col gap-4">
                {header}
                <DashboardSkeleton />
            </section>
        );
    }

    // Resolved, not joined — no personal section (signup stays reachable via
    // the hero and markets CTAs).
    if (!profile?.joined) return null;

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
                    <div className="flex w-full flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <KpiLabel>{t('profileLabel')}</KpiLabel>
                        {eliminated ? (
                            <span className="rounded-[2px] bg-[#e5be24] px-2 py-[2px] text-[10px] font-bold tracking-[1.4px] text-[#171b2c] uppercase">
                                {t('statusEliminated')}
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
                    <div className="flex w-full flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <KpiLabel>{t('pointsLabel')}</KpiLabel>
                        <span className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#00dbe9]">
                            {t('ratioValue', { ratio: formatAmount(profile.pointRatio, 2) })}
                        </span>
                    </div>
                    <div className="flex w-full flex-col">
                        <p className="flex items-end gap-[10px]">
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
                    <div className="flex w-full flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between">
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
                        {profile.rank ? (
                            `#${profile.rank}`
                        ) : (
                            <>
                                # <span className="text-[#6e7280]">-</span>
                            </>
                        )}
                    </p>
                    <div className="flex w-full flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between">
                        {eliminated ? (
                            <span className="font-space-grotesk flex w-full rounded-[2px] bg-[#3b1a22] px-[8px] py-[4px] text-[10px] font-bold tracking-[1.4px] text-[#c4585e] uppercase">
                                {t('statusEliminated')}
                            </span>
                        ) : (
                            <>
                                <span className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#c4c5da]">
                                    {profile.rankGap !== null && profile.rank
                                        ? t('rankGap', {
                                              rank: formatAmount(profile.rank - 1, 0),
                                              gap: formatAmount(profile.rankGap, 0),
                                          })
                                        : t('rankTop')}
                                </span>
                                {/* Climb CTA is web-only — hidden inside the native app webview */}
                                {isNativeApp ? null : (
                                    <button
                                        type="button"
                                        onClick={handleClimb}
                                        className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#bbc3ff] transition-colors hover:text-[#00dbe9]"
                                    >
                                        {t('climb')} &gt;
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </KpiCard>
            </div>
        </section>
    );
});
