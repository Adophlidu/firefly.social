import styles from '#/components/FireflyHotpot/FireflyHotpot.module.css';

export function WinnersList() {
    return (
        <section className="space-y-6">
            <div className="space-y-2 text-center">
                <div className="inline-block rounded-md border-[3.5px] border-hotpot-border bg-hotpot-cream px-3 py-1 font-hotpotMono text-xs font-bold uppercase">
                    ROUND WINNERS &amp; SCHEDULE
                </div>
                <h2
                    className={`font-hotpotChango text-2xl text-hotpot-cream min-[640px]:text-4xl ${styles.comicStroke}`}
                >
                    中奖名单与分期规划
                </h2>
                <p className="font-hotpotFredoka text-sm font-medium text-hotpot-cream min-[640px]:text-base">
                    活动分为 3 轮有序推进，确保每位参会者均有机会品尝鲜美火锅
                </p>
            </div>

            <div className="grid grid-cols-1 gap-6 min-[768px]:grid-cols-3">
                {/* Phase 1: Completed */}
                <div className="space-y-4 rounded-3xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-6 shadow-hotpotComic">
                    <div className="flex items-center justify-between border-b-2 border-hotpot-border pb-3">
                        <div>
                            <span className="font-hotpotMono text-xs font-bold text-gray-500">
                                PHASE 01 (09.21 - 09.23)
                            </span>
                            <h3 className="font-hotpotChango text-base text-hotpot-border">首发开奖 · 已公布</h3>
                        </div>
                        <span className="flex size-7 items-center justify-center rounded-full border-2 border-hotpot-border bg-green-100 text-xs font-bold text-green-700">
                            ✓
                        </span>
                    </div>
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between rounded-xl border-[3.5px] border-hotpot-border bg-hotpot-parchment p-2 font-hotpotMono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded bg-hotpot-red text-[10px] text-white">
                                    🥑
                                </span>
                                <span>@alex.ff</span>
                            </div>
                            <span className="text-hotpot-deepred">SG$50 中奖</span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border-[3.5px] border-hotpot-border bg-hotpot-parchment p-2 font-hotpotMono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded bg-hotpot-yellow text-[10px] text-hotpot-border">
                                    🦀
                                </span>
                                <span>@marina_hdl.ff</span>
                            </div>
                            <span className="text-hotpot-deepred">SG$50 中奖</span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border-[3.5px] border-hotpot-border bg-hotpot-parchment p-2 font-hotpotMono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded bg-hotpot-purple text-[10px] text-white">
                                    ⚡
                                </span>
                                <span>@neo_sg.ff</span>
                            </div>
                            <span className="text-hotpot-deepred">SG$50 中奖</span>
                        </div>
                    </div>
                    <div className="text-center font-hotpotMono text-[11px] font-semibold text-gray-500">
                        首批 100 张凭据已发放并上链
                    </div>
                </div>

                {/* Phase 2: Active Highlight */}
                <div className="space-y-4 rounded-3xl border-4 border-hotpot-border bg-hotpot-yellow p-6 shadow-hotpotComicLg min-[768px]:-translate-y-1">
                    <div className="flex items-center justify-between border-b-2 border-hotpot-border pb-3">
                        <div>
                            <span className="font-hotpotMono text-xs font-bold text-hotpot-deepred">
                                PHASE 02 (09.24 - 09.25)
                            </span>
                            <h3 className="font-hotpotChango text-base text-hotpot-deepred">今日进行中 · 即时抽</h3>
                        </div>
                        <span className="flex size-7 animate-pulse items-center justify-center rounded-full border-2 border-hotpot-border bg-hotpot-red text-xs font-bold text-white">
                            ●
                        </span>
                    </div>
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between rounded-xl border-[3.5px] border-hotpot-border bg-white p-2 font-hotpotMono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded bg-hotpot-orange text-[10px] text-white">
                                    🍜
                                </span>
                                <span>@crypto_chef.ff</span>
                            </div>
                            <span className="text-green-700">刚刚中奖</span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border-[3.5px] border-hotpot-border bg-white p-2 font-hotpotMono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded bg-hotpot-lime text-[10px] text-hotpot-border">
                                    🌶️
                                </span>
                                <span>@cyber_noodle.ff</span>
                            </div>
                            <span className="text-green-700">刚刚中奖</span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border-[3.5px] border-hotpot-border bg-white p-2 font-hotpotMono text-xs font-bold">
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded bg-hotpot-purple text-[10px] text-white">
                                    🍄
                                </span>
                                <span>@sarah_web3.ff</span>
                            </div>
                            <span className="text-green-700">刚刚中奖</span>
                        </div>
                    </div>
                    <div className="text-center font-hotpotMono text-[11px] font-bold text-hotpot-deepred">
                        当前池中剩余: 342 张代金券
                    </div>
                </div>

                {/* Phase 3: Locked */}
                <div className="space-y-4 rounded-3xl border-[3.5px] border-hotpot-border bg-hotpot-cream/90 p-6 shadow-hotpotComic">
                    <div className="flex items-center justify-between border-b-2 border-hotpot-border pb-3">
                        <div>
                            <span className="font-hotpotMono text-xs font-bold text-gray-500">
                                PHASE 03 (09.26 - 09.27)
                            </span>
                            <h3 className="font-hotpotChango text-base text-gray-700">终局蓄水 · 待解锁</h3>
                        </div>
                        <span className="flex size-7 items-center justify-center rounded-full border-2 border-hotpot-border bg-gray-200 text-xs font-bold text-gray-600">
                            🔒
                        </span>
                    </div>
                    <div className="space-y-2 rounded-2xl border-[3.5px] border-dashed border-hotpot-border bg-hotpot-parchment/60 p-6 text-center">
                        <div className="text-3xl">🍲</div>
                        <div className="font-hotpotChango text-sm text-hotpot-deepred">200 张终局代金券待抽</div>
                        <p className="font-hotpotFredoka text-xs text-gray-600">
                            将在新加坡 TOKEN2049 闭幕晚会当晚开启超级加倍爆率池！
                        </p>
                    </div>
                    <div className="text-center font-hotpotMono text-[11px] font-semibold text-gray-500">
                        9月26日 00:00准时开启
                    </div>
                </div>
            </div>
        </section>
    );
}
