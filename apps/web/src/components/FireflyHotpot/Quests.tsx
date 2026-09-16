export function Quests() {
    return (
        <section className="grid grid-cols-1 items-start gap-6 min-[1024px]:grid-cols-3" id="quests">
            {/* Quest List Card */}
            <div className="space-y-6 rounded-3xl border-[3.5px] border-hotpot-border bg-hotpot-parchment p-6 shadow-hotpotComicLg min-[640px]:p-8 min-[1024px]:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-hotpot-border pb-4">
                    <div>
                        <div className="font-hotpotMono text-xs font-bold uppercase tracking-widest text-hotpot-deepred">
                            TASK SYSTEM · 任务引导
                        </div>
                        <h3 className="font-hotpotChango text-xl text-hotpot-deepred min-[640px]:text-2xl">
                            完成社媒任务并核验资格
                        </h3>
                    </div>
                    <div className="rounded-xl border-[3.5px] border-hotpot-border bg-hotpot-cream px-3 py-1.5 font-hotpotMono text-xs font-bold text-hotpot-border shadow-hotpotComicSm">
                        已达成: <span className="font-hotpotChango text-sm text-hotpot-red">2</span> / 3 任务
                    </div>
                </div>

                {/* Task Items */}
                <div className="space-y-4">
                    {/* Task 1: Twitter */}
                    <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-4 shadow-hotpotComicSm transition hover:translate-x-0.5 min-[640px]:flex-row min-[640px]:items-center min-[640px]:p-5">
                        <div className="flex items-start space-x-3.5">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-hotpot-border bg-black font-hotpotChango text-lg text-white">
                                𝕏
                            </div>
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <h4 className="font-hotpotFredoka text-sm font-bold text-hotpot-border min-[640px]:text-base">
                                        转发 Twitter 活动推文并提及 @Firefly &amp; @Haidilao
                                    </h4>
                                    <span className="rounded bg-red-100 px-1.5 py-0.5 font-hotpotMono text-[10px] font-bold text-red-700">
                                        Social
                                    </span>
                                </div>
                                <p className="text-xs font-medium text-gray-600">
                                    转发活动官方海报，带标签 #Web3Hotpot #TOKEN2049 并艾特两位好友
                                </p>
                            </div>
                        </div>
                        <button className="w-full shrink-0 rounded-xl border-[3.5px] border-hotpot-border bg-hotpot-yellow px-4 py-2 font-hotpotBungee text-xs text-hotpot-border shadow-hotpotComicSm hover:bg-yellow-400 min-[640px]:w-auto">
                            去完成 (GO) →
                        </button>
                    </div>

                    {/* Task 2: Lens / Farcaster */}
                    <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-4 opacity-95 shadow-hotpotComicSm min-[640px]:flex-row min-[640px]:items-center min-[640px]:p-5">
                        <div className="flex items-start space-x-3.5">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-hotpot-border bg-hotpot-purple font-hotpotChango text-lg text-white">
                                🌿
                            </div>
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <h4 className="font-hotpotFredoka text-sm font-bold text-hotpot-border min-[640px]:text-base">
                                        关注 Firefly 官方 Lens &amp; Farcaster 频道
                                    </h4>
                                    <span className="rounded bg-green-100 px-1.5 py-0.5 font-hotpotMono text-[10px] font-bold text-green-700">
                                        Verified
                                    </span>
                                </div>
                                <p className="text-xs font-medium text-gray-600">
                                    已自动核验绑定地址在去中心化社交协议上的关注关系
                                </p>
                            </div>
                        </div>
                        <span className="flex w-full items-center justify-center gap-1.5 rounded-xl border-[3.5px] border-hotpot-border bg-green-200 px-4 py-2 font-hotpotBungee text-xs text-green-900 min-[640px]:w-auto">
                            <span>已完成</span>
                            <span>✓</span>
                        </span>
                    </div>

                    {/* Task 3: Community */}
                    <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-4 shadow-hotpotComicSm min-[640px]:flex-row min-[640px]:items-center min-[640px]:p-5">
                        <div className="flex items-start space-x-3.5">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-hotpot-border bg-hotpot-orange font-hotpotChango text-lg text-white">
                                🍲
                            </div>
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <h4 className="font-hotpotFredoka text-sm font-bold text-hotpot-border min-[640px]:text-base">
                                        参与社区互动留言并分享最爱锅底配方
                                    </h4>
                                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-hotpotMono text-[10px] font-bold text-amber-800">
                                        Community
                                    </span>
                                </div>
                                <p className="text-xs font-medium text-gray-600">
                                    番茄牛尾、清油麻辣还是三鲜？在社区专栏投下你的一票
                                </p>
                            </div>
                        </div>
                        <span className="flex w-full items-center justify-center gap-1.5 rounded-xl border-[3.5px] border-hotpot-border bg-amber-200 px-4 py-2 font-hotpotBungee text-xs text-amber-900 min-[640px]:w-auto">
                            <span>进行中</span>
                            <span className="animate-spin text-sm">⟳</span>
                        </span>
                    </div>
                </div>

                {/* Task Progress & Verification Button */}
                <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream/80 p-4 min-[640px]:flex-row">
                    <div className="space-y-1 text-center min-[640px]:text-left">
                        <div className="font-hotpotFredoka text-sm font-bold text-hotpot-deepred">
                            进度指示：已达成 66%
                        </div>
                        <div className="h-3.5 w-48 overflow-hidden rounded-full border-[3.5px] border-hotpot-border bg-gray-200">
                            <div className="h-full rounded-full bg-hotpot-red" style={{ width: '66%' }} />
                        </div>
                    </div>
                    <button className="w-full rounded-xl border-[3.5px] border-hotpot-border bg-hotpot-red px-6 py-2.5 font-hotpotBungee text-xs text-white shadow-hotpotComicSm transition hover:translate-y-0.5 hover:bg-hotpot-darkred min-[640px]:w-auto min-[640px]:text-sm">
                        一键检验任务资格 (VERIFY TASKS) ⚡
                    </button>
                </div>
            </div>

            {/* Quick Rules Comic Callout */}
            <div className="space-y-4 rounded-3xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-6 shadow-hotpotComicLg">
                <div className="flex items-center space-x-2">
                    <span className="text-2xl">📋</span>
                    <h4 className="font-hotpotChango text-lg text-hotpot-deepred">抽奖参与细则</h4>
                </div>
                <ul className="space-y-3 font-hotpotFredoka text-xs font-semibold text-gray-800 min-[640px]:text-sm">
                    <li className="flex items-start gap-2">
                        <span className="font-hotpotMono font-bold text-hotpot-red">01.</span>
                        <span>每个 Web3 地址 / Lens 身份在第一阶段限抽取一次 SG$50 抵扣券。</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="font-hotpotMono font-bold text-hotpot-red">02.</span>
                        <span>抽中凭证即刻上链铸造并在电子券包中出示动态核验码。</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="font-hotpotMono font-bold text-hotpot-red">03.</span>
                        <span>适用于新加坡 Marina Bay Sands、Bugis+、Marina Square 指定直营门店。</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="font-hotpotMono font-bold text-hotpot-red">04.</span>
                        <span>本次活动由 Firefly 社区联合海底捞新加坡提供无门槛用餐赞助。</span>
                    </li>
                </ul>
                <div className="rounded-xl border-[3.5px] border-dashed border-hotpot-border bg-hotpot-parchment p-3 text-center">
                    <span className="font-hotpotMono text-xs font-bold text-hotpot-darkred">
                        客服与现场服务：Telegram @HaidilaoWeb3SG
                    </span>
                </div>
            </div>
        </section>
    );
}
