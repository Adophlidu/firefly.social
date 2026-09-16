import { memo } from 'react';

const PHASE_1_WINNERS = [
    { handle: '@alex.ff', emoji: '🥑', bg: 'bg-brand-red' },
    { handle: '@marina_hdl.ff', emoji: '🦀', bg: 'bg-brand-yellow' },
    { handle: '@neo_sg.ff', emoji: '⚡', bg: 'bg-brand-purple' },
];

const PHASE_2_WINNERS = [
    { handle: '@crypto_chef.ff', emoji: '🍜', bg: 'bg-brand-orange' },
    { handle: '@cyber_noodle.ff', emoji: '🌶️', bg: 'bg-brand-lime' },
    { handle: '@sarah_web3.ff', emoji: '🍄', bg: 'bg-brand-purple' },
];

function WinnerRow({ handle, emoji, bg }: { handle: string; emoji: string; bg: string }) {
    return (
        <div className="bg-brand-parchment comic-border-thick flex items-center justify-between rounded-xl p-2 font-mono text-xs font-bold">
            <div className="flex items-center gap-2">
                <span className={`${bg} flex h-5 w-5 items-center justify-center rounded text-[10px] text-white`}>
                    {emoji}
                </span>
                <span>{handle}</span>
            </div>
            <span className="text-brand-deepred">SG$50 中奖</span>
        </div>
    );
}

export const WinnersList = memo(function WinnersList() {
    return (
        <section className="space-y-6" data-purpose="winners-list">
            <div className="space-y-2 text-center">
                <h2 className="font-rise text-brand-cream comic-stroke text-3xl sm:text-5xl sm:leading-[60px]">
                    ROUND WINNERS
                </h2>
                <p className="font-fredoka text-brand-cream text-sm font-medium sm:text-base">
                    活动分为 3 轮有序推进，确保每位参会者均有机会品尝鲜美火锅
                </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {/* Phase 1: Completed */}
                <div className="bg-brand-cream comic-border-thick shadow-comic space-y-4 rounded-3xl p-6">
                    <div className="border-brand-border flex items-center justify-between border-b-2 pb-3">
                        <div>
                            <span className="font-mono text-xs font-bold text-gray-500">PHASE 01 (09.30)</span>
                            <h3 className="font-chango text-brand-border text-base">首发开奖 · 已公布</h3>
                        </div>
                        <span className="border-brand-border flex h-7 w-7 items-center justify-center rounded-full border-2 bg-green-100 text-xs font-bold text-green-700">
                            ✓
                        </span>
                    </div>
                    <div className="space-y-2.5">
                        {PHASE_1_WINNERS.map((winner) => (
                            <WinnerRow key={winner.handle} {...winner} />
                        ))}
                    </div>
                    <div className="text-center font-mono text-[11px] font-semibold text-gray-500">
                        首批 100 张凭据已发放
                    </div>
                </div>

                {/* Phase 2: Completed */}
                <div className="bg-brand-cream comic-border-thick shadow-comic space-y-4 rounded-3xl p-6">
                    <div className="border-brand-border flex items-center justify-between border-b-2 pb-3">
                        <div>
                            <span className="font-mono text-xs font-bold text-gray-500">PHASE 02 (10.02)</span>
                            <h3 className="font-chango text-brand-border text-base">已公布</h3>
                        </div>
                        <span className="border-brand-border flex h-7 w-7 items-center justify-center rounded-full border-2 bg-green-100 text-xs font-bold text-green-700">
                            ✓
                        </span>
                    </div>
                    <div className="space-y-2.5">
                        {PHASE_2_WINNERS.map((winner) => (
                            <WinnerRow key={winner.handle} {...winner} />
                        ))}
                    </div>
                    <div className="text-center font-mono text-[11px] font-semibold text-gray-500">
                        次批 100 张凭据已发放
                    </div>
                </div>

                {/* Phase 3: Locked */}
                <div className="bg-brand-cream/90 comic-border-thick shadow-comic space-y-4 rounded-3xl p-6">
                    <div className="border-brand-border border-b-2 pb-3">
                        <span className="font-mono text-xs font-bold text-gray-500">PHASE 03 (10.01)</span>
                        <h3 className="font-chango text-base text-gray-700">待解锁</h3>
                    </div>
                    <div className="bg-brand-parchment/60 comic-border-thick flex flex-col items-center justify-center space-y-2 rounded-2xl border-dashed p-8 text-center">
                        <div className="text-4xl">🍲</div>
                        <div className="font-fredoka text-brand-deepred text-sm">70 张终局代金券待抽</div>
                    </div>
                    <div className="text-center font-mono text-[11px] font-semibold text-gray-500">
                        10月1日 12:00准时开启
                    </div>
                </div>
            </div>
        </section>
    );
});
