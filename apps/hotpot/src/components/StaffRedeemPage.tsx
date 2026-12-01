'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export const StaffRedeemPage = memo(function StaffRedeemPage() {
    return (
        <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 py-10">
            <div className="space-y-1 text-center">
                <p className="font-mono text-[10px] font-bold tracking-widest text-[#fff8eb]/70 uppercase">
                    Haidilao × Mask Network
                </p>
                <h1 className="font-chango text-brand-cream text-2xl">
                    <Trans>Staff Redeem</Trans>
                </h1>
                <p className="font-fredoka text-sm font-semibold text-[#fff8eb]/80">
                    <Trans>This giveaway has ended</Trans>
                </p>
            </div>

            <div className="bg-brand-cream comic-border-thick shadow-comic-lg space-y-5 rounded-3xl p-6">
                <div className="rounded-2xl border-2 border-amber-700 bg-amber-50 px-4 py-4 text-center">
                    <p className="font-chango text-sm text-amber-900">
                        <Trans>This giveaway has ended</Trans>
                    </p>
                    <p className="font-fredoka mt-2 text-xs font-semibold text-amber-800">
                        <Trans>Voucher redemption is no longer available.</Trans>
                    </p>
                </div>

                <button
                    className="font-bungee comic-border-thick shadow-comic w-full cursor-not-allowed rounded-2xl bg-gray-400 px-4 py-4 text-sm text-white"
                    disabled
                    type="button"
                >
                    <Trans>Scan QR code</Trans>
                </button>
            </div>
        </main>
    );
});
