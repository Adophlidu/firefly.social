import styles from '#/components/FireflyHotpot/FireflyHotpot.module.css';

export function Roadmap() {
    return (
        <section className="space-y-6" id="roadmap">
            <div className="space-y-2 text-center">
                <div className="inline-block rounded-md border-[3.5px] border-hotpot-border bg-hotpot-cream px-3 py-1 font-hotpotMono text-xs font-bold uppercase">
                    STEP BY STEP GUIDE
                </div>
                <h2
                    className={`font-hotpotChango text-2xl text-hotpot-cream min-[640px]:text-4xl ${styles.comicStroke}`}
                >
                    活动全流程 (ROADMAP)
                </h2>
                <p className="font-hotpotFredoka text-sm font-medium text-hotpot-cream min-[640px]:text-base">
                    简单四步，从链上社交互动直达海底捞美味火锅
                </p>
            </div>

            {/* 4 Step Comic Badges */}
            <div className="grid grid-cols-1 gap-4 min-[768px]:grid-cols-2 min-[1024px]:grid-cols-4">
                {/* Step 1 */}
                <div className="relative flex flex-col justify-between rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-5 shadow-hotpotComic">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="rounded bg-hotpot-border px-2 py-0.5 font-hotpotMono text-xs font-bold text-white">
                                STEP 01
                            </span>
                            <span className="rounded-full border border-green-800 bg-green-100 px-2 py-0.5 font-hotpotMono text-xs font-bold text-green-700">
                                已报名 ✓
                            </span>
                        </div>
                        <h3 className="font-hotpotChango text-lg text-hotpot-deepred">连接钱包注册</h3>
                        <p className="font-hotpotFredoka text-xs leading-relaxed text-gray-700">
                            使用 Web3 钱包或 Firefly 账号一键登入，自动绑定你的新加坡活动专属身份码。
                        </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-gray-300 pt-3 font-hotpotMono text-[11px] font-bold text-gray-500">
                        <span>状态: 已就绪</span>
                        <span className="text-hotpot-deepred">WALLET CONNECTED</span>
                    </div>
                </div>

                {/* Step 2 (Active highlight) */}
                <div className="relative flex flex-col justify-between rounded-2xl border-4 border-hotpot-border bg-hotpot-yellow p-5 shadow-hotpotComicLg min-[768px]:-translate-y-2">
                    <div className="absolute -top-3 right-4 rounded border border-hotpot-border bg-hotpot-red px-2 py-0.5 font-hotpotBungee text-[10px] text-white">
                        IN PROGRESS
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="rounded bg-hotpot-deepred px-2 py-0.5 font-hotpotMono text-xs font-bold text-white">
                                STEP 02
                            </span>
                            <span className="rounded-full border border-hotpot-border bg-white/80 px-2 py-0.5 font-hotpotMono text-xs font-bold text-hotpot-deepred">
                                2/3 完成
                            </span>
                        </div>
                        <h3 className="font-hotpotChango text-lg text-hotpot-deepred">完成社媒互动任务</h3>
                        <p className="font-hotpotFredoka text-xs font-semibold leading-relaxed text-hotpot-border">
                            在 X/Twitter、Farcaster 与 Lens 平台转发并关注指定官方频道，点燃社区热度。
                        </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-hotpot-border/30 pt-3 font-hotpotMono text-[11px] font-bold text-hotpot-deepred">
                        <span>还差 1 个任务</span>
                        <a className="font-hotpotBungee underline hover:text-white" href="#quests">
                            去完成 →
                        </a>
                    </div>
                </div>

                {/* Step 3 */}
                <div className="relative flex flex-col justify-between rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-5 shadow-hotpotComic">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="rounded bg-hotpot-border px-2 py-0.5 font-hotpotMono text-xs font-bold text-white">
                                STEP 03
                            </span>
                            <span className="rounded-full border border-blue-800 bg-blue-100 px-2 py-0.5 font-hotpotMono text-xs font-bold text-blue-700">
                                资格待激活
                            </span>
                        </div>
                        <h3 className="font-hotpotChango text-lg text-hotpot-deepred">抽取 SG$50 代金券</h3>
                        <p className="font-hotpotFredoka text-xs leading-relaxed text-gray-700">
                            完成全部任务即可激活海底捞盲盒沸腾抽奖机，即刻抽取无门槛餐券凭据。
                        </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-gray-300 pt-3 font-hotpotMono text-[11px] font-bold text-gray-500">
                        <span>每日奖池 500 张</span>
                        <span className="font-bold text-hotpot-red">100% 盲盒机会</span>
                    </div>
                </div>

                {/* Step 4 */}
                <div className="relative flex flex-col justify-between rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-5 shadow-hotpotComic">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="rounded bg-hotpot-border px-2 py-0.5 font-hotpotMono text-xs font-bold text-white">
                                STEP 04
                            </span>
                            <span className="border-purple-800 bg-purple-100 text-purple-700 rounded-full border px-2 py-0.5 font-hotpotMono text-xs font-bold">
                                新加坡全城
                            </span>
                        </div>
                        <h3 className="font-hotpotChango text-lg text-hotpot-deepred">门店扫码核销吃火锅</h3>
                        <p className="font-hotpotFredoka text-xs leading-relaxed text-gray-700">
                            出示电子券条形码于滨海湾金沙(MBS)、Bugis+ 或 Marina Square 门店享用火锅抵扣。
                        </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t-2 border-dashed border-gray-300 pt-3 font-hotpotMono text-[11px] font-bold text-gray-500">
                        <span>堂食直接减免</span>
                        <span className="font-bold text-hotpot-orange">MBS / Bugis+</span>
                    </div>
                </div>
            </div>
        </section>
    );
}
