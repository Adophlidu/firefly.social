import { memo } from 'react';

export const WinnersList = memo(function WinnersList() {
    return (
        <section className="space-y-6" data-purpose="winners-list">
            <div className="space-y-2 text-center">
                <div className="bg-brand-cream comic-border-thick inline-block rounded-md px-3 py-1 font-mono text-xs font-bold uppercase">
                    ROUND WINNERS &amp; SCHEDULE
                </div>
                <h2 className="font-chango text-brand-cream comic-stroke text-2xl sm:text-4xl">中奖名单与分期规划</h2>
                <p className="font-fredoka text-brand-cream text-sm font-medium sm:text-base">
                    活动分为 3 轮有序推进，确保每位参会者均有机会品尝鲜美火锅
                </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {/* Phase 1: Completed */}
                <div className="bg-brand-cream comic-border-thick shadow-comic space-y-4 rounded-3xl p-6">
                    <div className="border-brand-border flex items-center justify-between border-b-2 pb-3">
                        <div>
                            <span className="font-mono text-xs font-bold text-gray-500">PHASE 01 (09.21 - 09.23)</span>
                            <h3 className="font-chango text-brand-border text-base">首发开奖 · 已公布</h3>
                        </div>
                        <span className="border-brand-border flex h-7 w-7 items-center justify-center rounded-full border-2 bg-green-100 text-xs font-bold text-green-700">
                            ✓
                        </span>
                    </div>
                    <div className="space-y-2.5">
                        <div className="bg-brand-parchment comic-border-thick flex items-center justify-between rounded-xl p-2 font-mono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="bg-brand-red flex h-6 w-6 items-center justify-center rounded text-[10px] text-white">
                                    🥑
                                </span>
                                <span>@alex.ff</span>
                            </div>
                            <span className="text-brand-deepred">SG$50 中奖</span>
                        </div>
                        <div className="bg-brand-parchment comic-border-thick flex items-center justify-between rounded-xl p-2 font-mono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="bg-brand-yellow text-brand-border flex h-6 w-6 items-center justify-center rounded text-[10px]">
                                    🦀
                                </span>
                                <span>@marina_hdl.ff</span>
                            </div>
                            <span className="text-brand-deepred">SG$50 中奖</span>
                        </div>
                        <div className="bg-brand-parchment comic-border-thick flex items-center justify-between rounded-xl p-2 font-mono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="bg-brand-purple flex h-6 w-6 items-center justify-center rounded text-[10px] text-white">
                                    ⚡
                                </span>
                                <span>@neo_sg.ff</span>
                            </div>
                            <span className="text-brand-deepred">SG$50 中奖</span>
                        </div>
                    </div>
                    <div className="text-center font-mono text-[11px] font-semibold text-gray-500">
                        首批 100 张凭据已发放并上链
                    </div>
                </div>

                {/* Phase 2: Active Highlight */}
                <div className="bg-brand-yellow comic-border-thick shadow-comic-lg transform space-y-4 rounded-3xl border-4 p-6 md:-translate-y-1">
                    <div className="border-brand-border flex items-center justify-between border-b-2 pb-3">
                        <div>
                            <span className="text-brand-deepred font-mono text-xs font-bold">
                                PHASE 02 (09.24 - 09.25)
                            </span>
                            <h3 className="font-chango text-brand-deepred text-base">今日进行中 · 即时抽</h3>
                        </div>
                        <span className="bg-brand-red border-brand-border flex h-7 w-7 animate-pulse items-center justify-center rounded-full border-2 text-xs font-bold text-white">
                            ●
                        </span>
                    </div>
                    <div className="space-y-2.5">
                        <div className="comic-border-thick flex items-center justify-between rounded-xl bg-white p-2 font-mono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="bg-brand-orange flex h-6 w-6 items-center justify-center rounded text-[10px] text-white">
                                    🍜
                                </span>
                                <span>@crypto_chef.ff</span>
                            </div>
                            <span className="text-green-700">刚刚中奖</span>
                        </div>
                        <div className="comic-border-thick flex items-center justify-between rounded-xl bg-white p-2 font-mono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="bg-brand-lime text-brand-border flex h-6 w-6 items-center justify-center rounded text-[10px]">
                                    🌶️
                                </span>
                                <span>@cyber_noodle.ff</span>
                            </div>
                            <span className="text-green-700">刚刚中奖</span>
                        </div>
                        <div className="comic-border-thick flex items-center justify-between rounded-xl bg-white p-2 font-mono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="bg-brand-purple flex h-6 w-6 items-center justify-center rounded text-[10px] text-white">
                                    🍄
                                </span>
                                <span>@sarah_web3.ff</span>
                            </div>
                            <span className="text-green-700">刚刚中奖</span>
                        </div>
                    </div>
                    <div className="text-brand-deepred text-center font-mono text-[11px] font-bold">
                        当前池中剩余: 342 张代金券
                    </div>
                </div>

                {/* Phase 3: Locked */}
                <div className="bg-brand-cream/90 comic-border-thick shadow-comic space-y-4 rounded-3xl p-6">
                    <div className="border-brand-border flex items-center justify-between border-b-2 pb-3">
                        <div>
                            <span className="font-mono text-xs font-bold text-gray-500">PHASE 03 (09.26 - 09.27)</span>
                            <h3 className="font-chango text-base text-gray-700">终局蓄水 · 待解锁</h3>
                        </div>
                        <span className="border-brand-border flex h-7 w-7 items-center justify-center rounded-full border-2 bg-gray-200 text-xs font-bold text-gray-600">
                            🔒
                        </span>
                    </div>
                    <div className="bg-brand-parchment/60 comic-border-thick space-y-2 rounded-2xl border-dashed p-6 text-center">
                        <div className="text-3xl">🍲</div>
                        <div className="font-chango text-brand-deepred text-sm">200 张终局代金券待抽</div>
                        <p className="font-fredoka text-xs text-gray-600">
                            将在新加坡 TOKEN2049 闭幕晚会当晚开启超级加倍爆率池！
                        </p>
                    </div>
                    <div className="text-center font-mono text-[11px] font-semibold text-gray-500">
                        9月26日 00:00准时开启
                    </div>
                </div>
            </div>
        </section>
    );
});
