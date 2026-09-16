import { CountdownTimer } from '#/components/FireflyHotpot/CountdownTimer.js';
import styles from '#/components/FireflyHotpot/FireflyHotpot.module.css';
import { Image } from '#/esm/Image.js';

export function Hero() {
    return (
        <section className="space-y-8">
            {/* Big Expressive Comic Title */}
            <div className="mx-auto max-w-4xl space-y-4 text-center">
                <div className="inline-flex -rotate-1 items-center gap-2 rounded-full border-[3.5px] border-hotpot-border bg-hotpot-yellow px-4 py-1.5 font-hotpotBungee text-xs uppercase tracking-wider text-hotpot-border shadow-hotpotComicSm">
                    <span>🌶️ SINGAPORE TOKEN2049 EXCLUSIVE EVENT</span>
                </div>
                <h1
                    className={`font-hotpotChango text-3xl uppercase leading-tight tracking-wide text-hotpot-cream min-[640px]:text-5xl min-[768px]:text-6xl min-[1024px]:text-7xl ${styles.comicStroke}`}
                >
                    WEB3 HOTPOT
                    <br />
                    <span className="text-hotpot-yellow">GIVEAWAY!</span>
                </h1>
                <p className="mx-auto max-w-3xl font-hotpotFredoka text-base font-semibold leading-snug text-hotpot-cream/95 drop-shadow-md min-[640px]:text-xl min-[768px]:text-2xl">
                    在新加坡区块链黄金周期间完成去中心化社交任务，抽取官方{' '}
                    <span className="inline-block rotate-1 rounded border-[3.5px] border-hotpot-border bg-hotpot-parchment px-2 py-0.5 font-bold text-hotpot-deepred">
                        SG$50 海底捞无门槛代金券
                    </span>
                    ！
                </p>
            </div>

            {/* Hero Central Visual with Comic Tape & Poster Frame */}
            <div className="relative mx-auto max-w-5xl">
                {/* Adhesive tape decorations */}
                <div className="absolute -top-4 left-10 z-20 h-7 w-24 -rotate-6 border-2 border-hotpot-border bg-hotpot-parchment/90 shadow-sm" />
                <div className="absolute -top-4 right-10 z-20 h-7 w-24 rotate-[4deg] border-2 border-hotpot-border bg-hotpot-parchment/90 shadow-sm" />
                {/* Poster Box */}
                <div className="relative overflow-hidden rounded-3xl border-[3.5px] border-hotpot-border bg-hotpot-cream p-3 shadow-hotpotComicXl min-[640px]:p-5">
                    <div className="group relative overflow-hidden rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-darkred">
                        <Image
                            alt="Web3 Hotpot Giveaway - Haidilao Singapore Comic Art"
                            className="h-auto w-full object-cover transition-transform duration-300 hover:scale-[1.01]"
                            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDlvVML54dD4Wl9Uhcznrj9h0vpxOHqKAA5kL26NuJ9_8ShaKgemwyG5LoqD-ZWMFlBXja4O1rNEyPLc9pB9V-H8nLxpY3r9EoLwQR3JFkw6Ned99EC0E4wnfbITrWmZEZuyV5Kod_S_2ngwVfCC49iODKnpV9aHiVBAz9r7902mtQhRDwOYpvO8WLf9aHxBwUIgVjAFUBPp4qg_aKtRuXUyDVg-3uBs_9syrz7IHiPv6-e9WjvW80Y2A"
                            width={1200}
                            height={675}
                            priority
                        />
                        <div className="absolute bottom-3 left-3 hidden items-center gap-2 rounded-lg border-[3.5px] border-hotpot-border bg-hotpot-yellow/95 px-3 py-1.5 shadow-hotpotComicSm min-[640px]:flex">
                            <span className="font-hotpotBungee text-xs text-hotpot-border">
                                UP TO SG$3,000 VOUCHERS TO GRAB
                            </span>
                        </div>
                        <div className="absolute right-3 top-3 rounded-md border-[3.5px] border-hotpot-border bg-hotpot-red px-3 py-1 font-hotpotMono text-xs font-bold text-white shadow-hotpotComicSm">
                            ROUND 1: SEP 21 - 27
                        </div>
                    </div>
                </div>
            </div>

            {/* Retro Flip Countdown Timer & Hero CTA */}
            <div className="mx-auto max-w-4xl space-y-6 rounded-3xl border-[3.5px] border-hotpot-border bg-hotpot-parchment p-6 text-center shadow-hotpotComicLg min-[640px]:p-8">
                <div>
                    <h2 className="font-hotpotBungee text-lg tracking-wide text-hotpot-deepred min-[640px]:text-xl">
                        第一阶段报名抽奖倒计时 (ROUND 1 COUNTDOWN)
                    </h2>
                    <p className="font-hotpotFredoka text-sm font-semibold text-gray-700">
                        准时锁定名额 · 资格先到先得 · 每日中午12:00开奖
                    </p>
                </div>

                <CountdownTimer />

                {/* Chunky Action Button */}
                <div className="flex flex-col items-center justify-center gap-4 pt-2 min-[640px]:flex-row">
                    <a
                        className="inline-flex w-full items-center justify-center gap-3 rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-yellow px-8 py-4 font-hotpotChango text-base text-hotpot-border shadow-hotpotComic transition duration-150 hover:translate-x-1 hover:translate-y-1 hover:bg-yellow-400 hover:shadow-hotpotComicHover min-[640px]:w-auto min-[640px]:text-lg"
                        href="#quests"
                    >
                        <span>完成任务并解锁抽奖 (Start Quests to Win)</span>
                        <span className="text-xl">➔</span>
                    </a>
                    <a
                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-[3.5px] border-hotpot-border bg-hotpot-cream px-6 py-4 font-hotpotFredoka text-base font-bold text-hotpot-deepred shadow-hotpotComicSm transition hover:bg-white min-[640px]:w-auto"
                        href="#voucher-wallet"
                    >
                        <span>查看我的代金券 (My Tickets)</span>
                    </a>
                </div>
            </div>
        </section>
    );
}
