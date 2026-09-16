import { memo } from 'react';

export const Roadmap = memo(function Roadmap() {
    return (
        <section className="space-y-6" data-purpose="participation-roadmap" id="roadmap">
            <div className="space-y-2 text-center">
                <h2 className="font-rise text-brand-cream comic-stroke text-3xl sm:text-5xl sm:leading-[60px]">
                    ROADMAP
                </h2>
                <p className="font-fredoka text-brand-cream text-sm font-medium sm:text-base">
                    简单四步，从链上社交互动直达海底捞美味火锅
                </p>
            </div>

            {/* 4 Step Comic Badges */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Step 1 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic flex flex-col gap-3 rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                        <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                            STEP 01
                        </span>
                        <span className="rounded-full border border-green-800 bg-green-100 px-2 py-0.5 font-mono text-xs font-bold text-green-700">
                            已报名 ✓
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-lg">报名活动</h3>
                    <p className="font-fredoka text-xs leading-relaxed text-gray-700">
                        注册或登录你的Firefly账号报名参与新加坡线下专属活动。
                    </p>
                </div>

                {/* Step 2 (Active highlight) */}
                <div className="bg-brand-yellow comic-border-thick shadow-comic-lg relative flex transform flex-col gap-3 rounded-2xl border-4 p-5 md:-translate-y-2">
                    <div className="bg-brand-red font-bungee border-brand-border absolute -top-3 right-4 rounded border px-2 py-0.5 text-[10px] text-white">
                        IN PROGRESS
                    </div>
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
                        在社交平台转发活动，关注指定官方频道，留言互动点燃社区热度。
                    </p>
                </div>

                {/* Step 3 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic flex flex-col gap-3 rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                        <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                            STEP 03
                        </span>
                        <span className="text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold">
                            资格待激活
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-lg">SG$50 代金券抽奖</h3>
                    <p className="font-fredoka text-xs leading-relaxed text-gray-700">
                        完成全部任务即可激活海底捞抽奖机会，有三轮机会获得无门槛堂食代金券。
                    </p>
                </div>

                {/* Step 4 */}
                <div className="bg-brand-cream comic-border-thick shadow-comic flex flex-col gap-3 rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                        <span className="bg-brand-border rounded px-2 py-0.5 font-mono text-xs font-bold text-white">
                            STEP 04
                        </span>
                        <span className="text-brand-deepred border-brand-border rounded-full border bg-white/80 px-2 py-0.5 font-mono text-xs font-bold">
                            抽奖待完成
                        </span>
                    </div>
                    <h3 className="font-chango text-brand-deepred text-lg">门店扫码核销吃火锅</h3>
                    <p className="font-fredoka text-xs leading-relaxed text-gray-700">
                        出示二维码于新加坡指定海底捞门店（<span className="font-bold">MBS, Bugis+, Marina Square</span>
                        ）享用火锅抵扣。
                    </p>
                </div>
            </div>
        </section>
    );
});
