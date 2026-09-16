import { memo } from 'react';

export const Roadmap = memo(function Roadmap() {
    return (
        <section className="space-y-6" data-purpose="participation-roadmap" id="roadmap">
            <div className="space-y-2 text-center">
                <div className="bg-brand-cream comic-border-thick inline-block rounded-md px-3 py-1 font-mono text-xs font-bold uppercase">
                    STEP BY STEP GUIDE
                </div>
                <h2 className="font-chango text-brand-cream comic-stroke text-2xl sm:text-4xl">活动全流程 (ROADMAP)</h2>
                <p className="font-fredoka text-brand-cream text-sm font-medium sm:text-base">
                    简单四步，从链上社交互动直达海底捞美味火锅
                </p>
            </div>

            {/* 4 Step Comic Badges */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Step 1 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic relative flex flex-col justify-between rounded-2xl p-5">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                                STEP 01
                            </span>
                            <span className="rounded-full border border-green-800 bg-green-100 px-2 py-0.5 font-mono text-xs font-bold text-green-700">
                                已报名 ✓
                            </span>
                        </div>
                        <h3 className="font-chango text-brand-deepred text-lg">连接钱包注册</h3>
                        <p className="font-fredoka text-xs leading-relaxed text-gray-700">
                            使用 Web3 钱包或 Firefly 账号一键登入，自动绑定你的新加坡活动专属身份码。
                        </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-gray-300 pt-3 font-mono text-[11px] font-bold text-gray-500">
                        <span>状态: 已就绪</span>
                        <span className="text-brand-deepred">WALLET CONNECTED</span>
                    </div>
                </div>

                {/* Step 2 (Active highlight) */}
                <div className="bg-brand-yellow comic-border-thick shadow-comic-lg relative flex transform flex-col justify-between rounded-2xl border-4 p-5 md:-translate-y-2">
                    <div className="bg-brand-red font-bungee border-brand-border absolute -top-3 right-4 rounded border px-2 py-0.5 text-[10px] text-white">
                        IN PROGRESS
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="bg-brand-deepred rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                                STEP 02
                            </span>
                            <span className="text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold">
                                2/3 完成
                            </span>
                        </div>
                        <h3 className="font-chango text-brand-deepred text-lg">完成社媒互动任务</h3>
                        <p className="font-fredoka text-brand-border text-xs leading-relaxed font-semibold">
                            在 X/Twitter、Farcaster 与 Lens 平台转发并关注指定官方频道，点燃社区热度。
                        </p>
                    </div>
                    <div className="border-brand-border/30 text-brand-deepred mt-4 flex items-center justify-between border-t-2 border-dashed pt-3 font-mono text-[11px] font-bold">
                        <span>还差 1 个任务</span>
                        <a className="font-bungee underline hover:text-white" href="#quests">
                            去完成 →
                        </a>
                    </div>
                </div>

                {/* Step 3 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic relative flex flex-col justify-between rounded-2xl p-5">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                                STEP 03
                            </span>
                            <span className="rounded-full border border-blue-800 bg-blue-100 px-2 py-0.5 font-mono text-xs font-bold text-blue-700">
                                资格待激活
                            </span>
                        </div>
                        <h3 className="font-chango text-brand-deepred text-lg">抽取 SG$50 代金券</h3>
                        <p className="font-fredoka text-xs leading-relaxed text-gray-700">
                            完成全部任务即可激活海底捞盲盒沸腾抽奖机，即刻抽取无门槛餐券凭据。
                        </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-gray-300 pt-3 font-mono text-[11px] font-bold text-gray-500">
                        <span>每日奖池 500 张</span>
                        <span className="text-brand-red font-bold">100% 盲盒机会</span>
                    </div>
                </div>

                {/* Step 4 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic relative flex flex-col justify-between rounded-2xl p-5">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                                STEP 04
                            </span>
                            <span className="rounded-full border border-purple-800 bg-purple-100 px-2 py-0.5 font-mono text-xs font-bold text-purple-700">
                                新加坡全城
                            </span>
                        </div>
                        <h3 className="font-chango text-brand-deepred text-lg">门店扫码核销吃火锅</h3>
                        <p className="font-fredoka text-xs leading-relaxed text-gray-700">
                            出示电子券条形码于滨海湾金沙(MBS)、Bugis+ 或 Marina Square 门店享用火锅抵扣。
                        </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-gray-300 pt-3 font-mono text-[11px] font-bold text-gray-500">
                        <span>堂食直接减免</span>
                        <span className="text-brand-orange font-bold">MBS / Bugis+</span>
                    </div>
                </div>
            </div>
        </section>
    );
});
