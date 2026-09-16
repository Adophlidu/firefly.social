import { memo } from 'react';

export const Quests = memo(function Quests() {
    return (
        <section
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3"
            data-purpose="quest-verification"
            id="quests"
        >
            {/* Quest List Card */}
            <div className="bg-brand-parchment comic-border-thick shadow-comic-lg space-y-6 rounded-3xl p-6 sm:p-8 lg:col-span-2">
                <div className="border-brand-border flex flex-wrap items-center justify-between gap-3 border-b-3 pb-4">
                    <div>
                        <div className="text-brand-deepred font-mono text-xs font-bold tracking-widest uppercase">
                            TASK SYSTEM · 任务引导
                        </div>
                        <h3 className="font-chango text-brand-deepred text-xl sm:text-2xl">完成社媒任务并核验资格</h3>
                    </div>
                    <div className="bg-brand-cream comic-border-thick text-brand-border shadow-comic-sm rounded-xl px-3 py-1.5 font-mono text-xs font-bold">
                        已达成: <span className="text-brand-red font-chango text-sm">2</span> / 3 任务
                    </div>
                </div>

                {/* Task Items */}
                <div className="space-y-4">
                    {/* Task 1: Twitter */}
                    <div className="bg-brand-cream comic-border-thick shadow-comic-sm flex flex-col items-start justify-between gap-4 rounded-2xl p-4 transition hover:translate-x-0.5 sm:flex-row sm:items-center sm:p-5">
                        <div className="flex items-start space-x-3.5">
                            <div className="font-chango border-brand-border flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border-2 bg-black text-lg text-white">
                                𝕏
                            </div>
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <h4 className="font-fredoka text-brand-border text-sm font-bold sm:text-base">
                                        转发 Twitter 活动推文并提及 @Firefly &amp; @Haidilao
                                    </h4>
                                    <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-red-700">
                                        Social
                                    </span>
                                </div>
                                <p className="text-xs font-medium text-gray-600">
                                    转发活动官方海报，带标签 #Web3Hotpot #TOKEN2049 并艾特两位好友
                                </p>
                            </div>
                        </div>
                        <button className="bg-brand-yellow text-brand-border font-bungee comic-border-thick shadow-comic-sm w-full flex-shrink-0 rounded-xl px-4 py-2 text-xs hover:bg-yellow-400 sm:w-auto">
                            去完成 (GO) →
                        </button>
                    </div>

                    {/* Task 2: Lens / Farcaster */}
                    <div className="bg-brand-cream comic-border-thick shadow-comic-sm flex flex-col items-start justify-between gap-4 rounded-2xl p-4 opacity-95 sm:flex-row sm:items-center sm:p-5">
                        <div className="flex items-start space-x-3.5">
                            <div className="bg-brand-purple font-chango border-brand-border flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border-2 text-lg text-white">
                                🌿
                            </div>
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <h4 className="font-fredoka text-brand-border text-sm font-bold sm:text-base">
                                        关注 Firefly 官方 Lens &amp; Farcaster 频道
                                    </h4>
                                    <span className="rounded bg-green-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-green-700">
                                        Verified
                                    </span>
                                </div>
                                <p className="text-xs font-medium text-gray-600">
                                    已自动核验绑定地址在去中心化社交协议上的关注关系
                                </p>
                            </div>
                        </div>
                        <span className="font-bungee comic-border-thick flex w-full items-center justify-center gap-1.5 rounded-xl bg-green-200 px-4 py-2 text-xs text-green-900 sm:w-auto">
                            <span>已完成</span>
                            <span>✓</span>
                        </span>
                    </div>

                    {/* Task 3: Community */}
                    <div className="bg-brand-cream comic-border-thick shadow-comic-sm flex flex-col items-start justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5">
                        <div className="flex items-start space-x-3.5">
                            <div className="bg-brand-orange font-chango border-brand-border flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border-2 text-lg text-white">
                                🍲
                            </div>
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <h4 className="font-fredoka text-brand-border text-sm font-bold sm:text-base">
                                        参与社区互动留言并分享最爱锅底配方
                                    </h4>
                                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800">
                                        Community
                                    </span>
                                </div>
                                <p className="text-xs font-medium text-gray-600">
                                    番茄牛尾、清油麻辣还是三鲜？在社区专栏投下你的一票
                                </p>
                            </div>
                        </div>
                        <span className="font-bungee comic-border-thick flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-200 px-4 py-2 text-xs text-amber-900 sm:w-auto">
                            <span>进行中</span>
                            <span className="animate-spin text-sm">⟳</span>
                        </span>
                    </div>
                </div>

                {/* Task Progress & Verification Button */}
                <div className="bg-brand-cream/80 comic-border-thick flex flex-col items-center justify-between gap-3 rounded-2xl p-4 sm:flex-row">
                    <div className="space-y-1 text-center sm:text-left">
                        <div className="font-fredoka text-brand-deepred text-sm font-bold">进度指示：已达成 66%</div>
                        <div className="comic-border-thick h-3.5 w-48 overflow-hidden rounded-full bg-gray-200">
                            <div className="bg-brand-red h-full rounded-full" style={{ width: '66%' }} />
                        </div>
                    </div>
                    <button className="bg-brand-red hover:bg-brand-darkred font-bungee comic-border-thick shadow-comic-sm w-full rounded-xl px-6 py-2.5 text-xs text-white transition hover:translate-y-0.5 sm:w-auto sm:text-sm">
                        一键检验任务资格 (VERIFY TASKS) ⚡
                    </button>
                </div>
            </div>

            {/* Quick Rules Comic Callout */}
            <div className="bg-brand-cream comic-border-thick shadow-comic-lg space-y-4 rounded-3xl p-6">
                <div className="flex items-center space-x-2">
                    <span className="text-2xl">📋</span>
                    <h4 className="font-chango text-brand-deepred text-lg">抽奖参与细则</h4>
                </div>
                <ul className="font-fredoka space-y-3 text-xs font-semibold text-gray-800 sm:text-sm">
                    <li className="flex items-start gap-2">
                        <span className="text-brand-red font-mono font-bold">01.</span>
                        <span>每个 Web3 地址 / Lens 身份在第一阶段限抽取一次 SG$50 抵扣券。</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="text-brand-red font-mono font-bold">02.</span>
                        <span>抽中凭证即刻上链铸造并在电子券包中出示动态核验码。</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="text-brand-red font-mono font-bold">03.</span>
                        <span>适用于新加坡 Marina Bay Sands、Bugis+、Marina Square 指定直营门店。</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="text-brand-red font-mono font-bold">04.</span>
                        <span>本次活动由 Firefly 社区联合海底捞新加坡提供无门槛用餐赞助。</span>
                    </li>
                </ul>
                <div className="bg-brand-parchment comic-border-thick rounded-xl border-dashed p-3 text-center">
                    <span className="text-brand-darkred font-mono text-xs font-bold">
                        客服与现场服务：Telegram @HaidilaoWeb3SG
                    </span>
                </div>
            </div>
        </section>
    );
});
