'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

const PHASE_1_WINNERS = [
    { handle: '@alex.ff', emoji: '🥑', bg: 'bg-brand-red' },
    { handle: '@marina_hdl.ff', emoji: '🦀', bg: 'bg-brand-yellow' },
    { handle: '@neo_sg.ff', emoji: '⚡', bg: 'bg-brand-purple' },
    { handle: '@satoshi_sg.ff', emoji: '🍢', bg: 'bg-brand-orange' },
    { handle: '@night_owl.ff', emoji: '🦉', bg: 'bg-brand-lime' },
    { handle: '@base_betty.ff', emoji: '🍡', bg: 'bg-brand-red' },
    { handle: '@zora_zack.ff', emoji: '🍥', bg: 'bg-brand-yellow' },
    { handle: '@op_olivia.ff', emoji: '🦑', bg: 'bg-brand-orange' },
    { handle: '@arb_amy.ff', emoji: '🦀', bg: 'bg-brand-lime' },
    { handle: '@gm_gary.ff', emoji: '☀️', bg: 'bg-brand-purple' },
];

const PHASE_2_WINNERS = [
    { handle: '@crypto_chef.ff', emoji: '🍜', bg: 'bg-brand-orange' },
    { handle: '@cyber_noodle.ff', emoji: '🌶️', bg: 'bg-brand-lime' },
    { handle: '@sarah_web3.ff', emoji: '🍄', bg: 'bg-brand-purple' },
    { handle: '@degen_lala.ff', emoji: '🦐', bg: 'bg-brand-red' },
    { handle: '@hotpot_hunter.ff', emoji: '🍲', bg: 'bg-brand-yellow' },
    { handle: '@sg_builder.ff', emoji: '🏗️', bg: 'bg-brand-orange' },
    { handle: '@moon_mei.ff', emoji: '🌙', bg: 'bg-brand-lime' },
    { handle: '@web3_wendy.ff', emoji: '🔥', bg: 'bg-brand-purple' },
    { handle: '@onchain_oscar.ff', emoji: '🦞', bg: 'bg-brand-red' },
    { handle: '@lens_lucy.ff', emoji: '🍱', bg: 'bg-brand-yellow' },
    { handle: '@farcaster_fan.ff', emoji: '🎣', bg: 'bg-brand-orange' },
];

function WinnerRow({ handle, emoji, bg }: { handle: string; emoji: string; bg: string }) {
    return (
        <div className="bg-brand-parchment comic-border-thick flex items-center justify-between rounded-[10px] p-[9px] font-mono text-[10px] font-bold sm:rounded-xl sm:p-2 sm:text-xs">
            <div className="flex items-center gap-2">
                <span className={`${bg} flex h-5 w-5 items-center justify-center rounded text-[10px] text-white`}>
                    {emoji}
                </span>
                <span>{handle}</span>
            </div>
            <span className="text-brand-deepred">
                <Trans>SG$50 winner</Trans>
            </span>
        </div>
    );
}

export const WinnersList = memo(function WinnersList() {
    return (
        <section className="space-y-6 sm:space-y-10" data-purpose="winners-list">
            <div className="space-y-3 text-center sm:space-y-2">
                <h2 className="font-rise text-brand-cream comic-stroke text-5xl leading-[60px] sm:text-[70px] sm:leading-[70px]">
                    ROUND WINNERS
                </h2>
                <p className="font-fredoka text-brand-cream mx-auto max-w-[254px] text-base leading-6 font-medium sm:max-w-none">
                    <Trans>The event runs across 3 orderly rounds, so every participant gets a chance at hotpot</Trans>
                </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {/* Phase 1: Completed */}
                <div className="bg-brand-cream comic-border-thick shadow-comic mx-auto w-full max-w-[328px] rounded-[20px] p-[22px] sm:max-w-none sm:rounded-3xl sm:p-6">
                    <div className="border-brand-border flex items-center justify-between border-b-2 pb-3">
                        <div>
                            <span className="font-mono text-xs font-bold text-gray-500">PHASE 01 (09.30)</span>
                            <h3 className="font-chango text-brand-border text-base">
                                <Trans>First draw · Announced</Trans>
                            </h3>
                        </div>
                        <span className="border-brand-border flex h-7 w-7 items-center justify-center rounded-full border-2 bg-green-100 text-xs font-bold text-green-700">
                            ✓
                        </span>
                    </div>
                    <div className="no-scrollbar mt-4 max-h-[254px] space-y-2 overflow-y-auto pr-1 sm:max-h-[310px] sm:space-y-2.5">
                        {PHASE_1_WINNERS.map((winner) => (
                            <WinnerRow key={winner.handle} {...winner} />
                        ))}
                    </div>
                    <div className="mt-4 text-center font-mono text-[11px] font-semibold text-gray-500">
                        <Trans>First batch of 100 vouchers issued</Trans>
                    </div>
                </div>

                {/* Phase 2: Completed */}
                <div className="bg-brand-cream comic-border-thick shadow-comic mx-auto w-full max-w-[328px] rounded-[20px] p-[22px] sm:max-w-none sm:rounded-3xl sm:p-6">
                    <div className="border-brand-border flex items-center justify-between border-b-2 pb-3">
                        <div>
                            <span className="font-mono text-xs font-bold text-gray-500">PHASE 02 (10.02)</span>
                            <h3 className="font-chango text-brand-border text-base">
                                <Trans>Announced</Trans>
                            </h3>
                        </div>
                        <span className="border-brand-border flex h-7 w-7 items-center justify-center rounded-full border-2 bg-green-100 text-xs font-bold text-green-700">
                            ✓
                        </span>
                    </div>
                    <div className="no-scrollbar mt-4 max-h-[254px] space-y-2 overflow-y-auto pr-1 sm:max-h-[310px] sm:space-y-2.5">
                        {PHASE_2_WINNERS.map((winner) => (
                            <WinnerRow key={winner.handle} {...winner} />
                        ))}
                    </div>
                    <div className="mt-4 text-center font-mono text-[11px] font-semibold text-gray-500">
                        <Trans>Second batch of 100 vouchers issued</Trans>
                    </div>
                </div>

                {/* Phase 3: Locked */}
                <div className="bg-brand-cream/90 comic-border-thick shadow-comic mx-auto flex min-h-[389px] w-full max-w-[328px] flex-col space-y-3 rounded-[20px] p-[22px] sm:min-h-0 sm:max-w-none sm:space-y-4 sm:rounded-3xl sm:p-6">
                    <div className="border-brand-border border-b-2 pb-3">
                        <span className="font-mono text-xs font-bold text-gray-500">PHASE 03 (10.01)</span>
                        <h3 className="font-chango text-base text-gray-700">
                            <Trans>Locked</Trans>
                        </h3>
                    </div>
                    <div className="bg-brand-parchment/60 comic-border-thick flex flex-1 flex-col items-center justify-center space-y-2 rounded-2xl border-dashed p-8 text-center">
                        <div className="text-4xl">🍲</div>
                        <div className="font-fredoka text-brand-deepred text-sm">
                            <Trans>70 final vouchers pending draw</Trans>
                        </div>
                    </div>
                    <div className="text-center font-mono text-[11px] font-semibold text-gray-500">
                        <Trans>Opens promptly at 12:00 on Oct 1</Trans>
                    </div>
                </div>
            </div>
        </section>
    );
});
