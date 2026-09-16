import { memo } from 'react';

function XIcon() {
    return (
        <svg fill="none" height="17" viewBox="0 0 17 17" width="17">
            <path
                d="M12.9 1.6h2.4L10.1 7.3l6.1 8.1h-4.8l-3.8-5-4.3 5H.9l5.6-6.2L.6 1.6h4.9l3.4 4.6L12.9 1.6Zm-.8 12.1h1.3L4.9 3h-1.4l8.6 10.7Z"
                fill="white"
            />
        </svg>
    );
}

function SunIcon() {
    return (
        <svg
            fill="none"
            height="17"
            viewBox="0 0 17 17"
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.4"
        >
            <circle cx="8.3" cy="8.9" r="3.3" />
            <path d="M8.3 1.4v1.7M8.3 13.9v1.6M3.4 3.4l1.2 1.2M12.2 12.2l1.2 1.2M1.4 8.3h1.7M13.9 8.3h1.6M4.6 12.2l-1.2 1.2M13.4 3.4l-1.2 1.2" />
        </svg>
    );
}

function ChatIcon() {
    return (
        <svg
            fill="none"
            height="17"
            viewBox="0 0 17 17"
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.4"
        >
            <path d="M6.3 16.2c3.3 1.7 7.3.7 9.5-2.3s1.4-7.1-1.2-9.7-8.1-3-11.1-.8S.4 9.7 2.1 13l-1.7 4.9 5.9-1.7Z" />
            <path d="M8.3 5.5v3.4M8.3 11.1h.008" />
        </svg>
    );
}

export const Quests = memo(function Quests() {
    return (
        <section className="space-y-6" data-purpose="quest-verification" id="quests">
            <h2 className="font-rise text-brand-cream comic-stroke text-center text-3xl sm:text-6xl sm:leading-[60px]">
                SOCIAL QUESTS
            </h2>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Quest List Card */}
                <div className="bg-brand-parchment comic-border-thick shadow-comic-lg space-y-4 rounded-3xl p-6 sm:p-8 lg:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <div className="text-brand-deepred font-mono text-xs font-bold tracking-widest uppercase">
                                QUEST GUIDE
                            </div>
                            <h3 className="font-chango text-brand-deepred text-xl sm:text-2xl">
                                完成社媒任务并核验资格
                            </h3>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <span className="text-brand-deepred font-fredoka text-xs font-medium">
                                进度指示：已达成 0%
                            </span>
                            <div className="comic-border-thick h-3 w-40 overflow-hidden rounded-full bg-gray-200">
                                <div className="bg-brand-red h-full rounded-full" style={{ width: '0%' }} />
                            </div>
                        </div>
                    </div>

                    {/* Task Items */}
                    <div className="space-y-3">
                        {/* Task 1: Twitter */}
                        <div className="bg-brand-cream comic-border-thick shadow-comic-sm flex flex-col items-start justify-between gap-4 rounded-2xl p-4 transition hover:translate-x-0.5 sm:flex-row sm:items-center sm:p-5">
                            <div className="flex items-start space-x-3.5">
                                <div className="border-brand-border flex h-[33px] w-[33px] flex-shrink-0 items-center justify-center rounded-xl border-2 bg-black">
                                    <XIcon />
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
                            <button
                                className="font-bungee comic-border-thick shadow-comic-sm w-full flex-shrink-0 rounded-xl bg-[#e24c4c] px-4 py-2 text-xs text-white hover:brightness-105 sm:w-auto"
                                type="button"
                            >
                                Complete it →
                            </button>
                        </div>

                        {/* Task 2: Lens / Farcaster */}
                        <div className="bg-brand-cream comic-border-thick shadow-comic-sm flex flex-col items-start justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5">
                            <div className="flex items-start space-x-3.5">
                                <div className="bg-brand-purple border-brand-border flex h-[33px] w-[33px] flex-shrink-0 items-center justify-center rounded-xl border-2">
                                    <SunIcon />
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
                            <button
                                className="font-bungee comic-border-thick shadow-comic-sm w-full flex-shrink-0 rounded-xl bg-[#16af4f] px-4 py-2 text-xs text-white hover:brightness-105 sm:w-auto"
                                type="button"
                            >
                                Complete it →
                            </button>
                        </div>

                        {/* Task 3: Community */}
                        <div className="bg-brand-cream comic-border-thick shadow-comic-sm flex flex-col items-start justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5">
                            <div className="flex items-start space-x-3.5">
                                <div className="bg-brand-orange border-brand-border flex h-[33px] w-[33px] flex-shrink-0 items-center justify-center rounded-xl border-2">
                                    <ChatIcon />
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
                            <button
                                className="font-bungee comic-border-thick shadow-comic-sm w-full flex-shrink-0 rounded-xl bg-[#e57f40] px-4 py-2 text-xs text-white hover:brightness-105 sm:w-auto"
                                type="button"
                            >
                                Complete it →
                            </button>
                        </div>
                    </div>
                </div>

                {/* Quick Rules Comic Callout */}
                <div className="bg-brand-cream comic-border-thick shadow-comic-lg flex h-full flex-col justify-between gap-4 rounded-3xl p-6">
                    <div className="space-y-4">
                        <div className="flex items-center space-x-2">
                            <span className="text-2xl">📋</span>
                            <h4 className="font-chango text-brand-deepred text-lg">抽奖参与细则</h4>
                        </div>
                        <ul className="font-fredoka space-y-3 text-xs font-semibold text-gray-800 sm:text-sm">
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">01.</span>
                                <span>
                                    每个 Firefly 账号只有一次 SG$50 抵扣券抽奖机会。重复、自动化或虚假报名将被取消资格。
                                </span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">02.</span>
                                <span>中奖后将核实关注状态及动态真实性；不符合要求的报名将由备选中奖者递补。</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">03.</span>
                                <span>报名后将分三轮随机抽奖，非先到先得。</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-brand-red font-mono font-bold">04.</span>
                                <span>
                                    代金券仅适用于新加坡 Marina Bay Sands，Bugis+, Marina Square 海底捞门店，并须于 2026
                                    年 10 月 31 日前完成核销。
                                </span>
                            </li>
                        </ul>
                    </div>
                    <div className="bg-brand-parchment comic-border-thick rounded-xl border-dashed p-3 text-center">
                        <span className="text-brand-darkred font-mono text-xs font-bold">CONTACT US</span>
                    </div>
                </div>
            </div>
        </section>
    );
});
