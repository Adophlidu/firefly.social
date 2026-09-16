import NextImage from 'next/image.js';
import { memo } from 'react';

import { CountdownTimer } from '#/components/CountdownTimer.js';

// TS7's NodeNext resolution reads the default export as the whole module namespace here
// (see apps/web/src/esm/Image.ts, which hits the same thing).
const Image = NextImage as unknown as typeof NextImage.default;

export const Hero = memo(function Hero() {
    return (
        <section className="space-y-8" data-purpose="hero-banner">
            {/* Big Expressive Comic Title */}
            <div className="mx-auto max-w-4xl space-y-4 text-center">
                <div className="bg-brand-yellow text-brand-border comic-border-thick shadow-comic-sm font-bungee inline-flex -rotate-1 transform items-center gap-2 rounded-full px-4 py-1.5 text-xs tracking-wider uppercase">
                    <span>🌶️ SINGAPORE TOKEN2049 EXCLUSIVE EVENT</span>
                </div>
                <h1 className="font-chango text-brand-cream comic-stroke text-3xl leading-tight tracking-wide uppercase sm:text-5xl md:text-6xl lg:text-7xl">
                    WEB3 HOTPOT
                    <br />
                    <span className="text-brand-yellow">GIVEAWAY!</span>
                </h1>
                <p className="text-brand-cream/95 font-fredoka mx-auto max-w-3xl text-base leading-snug font-semibold drop-shadow-md sm:text-xl md:text-2xl">
                    在新加坡区块链黄金周期间完成去中心化社交任务，抽取官方{' '}
                    <span className="bg-brand-parchment text-brand-deepred comic-border-thick inline-block rotate-1 transform rounded px-2 py-0.5 font-bold">
                        SG$50 海底捞无门槛代金券
                    </span>
                    ！
                </p>
            </div>

            {/* Hero Central Visual with Comic Tape & Poster Frame */}
            <div className="relative mx-auto max-w-5xl">
                {/* Adhesive tape decorations */}
                <div className="bg-brand-parchment/90 border-brand-border absolute -top-4 left-10 z-20 h-7 w-24 -rotate-6 transform border-2 shadow-sm" />
                <div className="bg-brand-parchment/90 border-brand-border absolute -top-4 right-10 z-20 h-7 w-24 rotate-4 transform border-2 shadow-sm" />
                {/* Poster Box */}
                <div className="bg-brand-cream comic-border-thick shadow-comic-xl relative overflow-hidden rounded-3xl p-3 sm:p-5">
                    <div className="comic-border-thick group bg-brand-darkred relative overflow-hidden rounded-2xl">
                        <Image
                            alt="Web3 Hotpot Giveaway - Haidilao Singapore Comic Art"
                            className="h-auto w-full transform object-cover transition-transform duration-300 hover:scale-[1.01]"
                            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDlvVML54dD4Wl9Uhcznrj9h0vpxOHqKAA5kL26NuJ9_8ShaKgemwyG5LoqD-ZWMFlBXja4O1rNEyPLc9pB9V-H8nLxpY3r9EoLwQR3JFkw6Ned99EC0E4wnfbITrWmZEZuyV5Kod_S_2ngwVfCC49iODKnpV9aHiVBAz9r7902mtQhRDwOYpvO8WLf9aHxBwUIgVjAFUBPp4qg_aKtRuXUyDVg-3uBs_9syrz7IHiPv6-e9WjvW80Y2A"
                            width={1200}
                            height={675}
                            priority
                        />
                        <div className="bg-brand-yellow/95 comic-border-thick shadow-comic-sm absolute bottom-3 left-3 hidden items-center gap-2 rounded-lg px-3 py-1.5 sm:flex">
                            <span className="font-bungee text-brand-border text-xs">
                                UP TO SG$3,000 VOUCHERS TO GRAB
                            </span>
                        </div>
                        <div className="bg-brand-red comic-border-thick shadow-comic-sm absolute top-3 right-3 rounded-md px-3 py-1 font-mono text-xs font-bold text-white">
                            ROUND 1: SEP 21 - 27
                        </div>
                    </div>
                </div>
            </div>

            {/* Retro Flip Countdown Timer & Hero CTA */}
            <div className="bg-brand-parchment comic-border-thick shadow-comic-lg mx-auto max-w-4xl space-y-6 rounded-3xl p-6 text-center sm:p-8">
                <div>
                    <h2 className="font-bungee text-brand-deepred text-lg tracking-wide sm:text-xl">
                        第一阶段报名抽奖倒计时 (ROUND 1 COUNTDOWN)
                    </h2>
                    <p className="font-fredoka text-sm font-semibold text-gray-700">
                        准时锁定名额 · 资格先到先得 · 每日中午12:00开奖
                    </p>
                </div>

                <CountdownTimer />

                {/* Chunky Action Button */}
                <div className="flex flex-col items-center justify-center gap-4 pt-2 sm:flex-row">
                    <a
                        className="bg-brand-yellow text-brand-border font-chango comic-border-thick shadow-comic hover:shadow-comic-hover inline-flex w-full transform items-center justify-center gap-3 rounded-2xl px-8 py-4 text-base transition duration-150 hover:translate-x-1 hover:translate-y-1 hover:bg-yellow-400 sm:w-auto sm:text-lg"
                        href="#quests"
                    >
                        <span>完成任务并解锁抽奖 (Start Quests to Win)</span>
                        <span className="text-xl">➔</span>
                    </a>
                    <a
                        className="bg-brand-cream text-brand-deepred font-fredoka comic-border-thick shadow-comic-sm inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold transition hover:bg-white sm:w-auto"
                        href="#voucher-wallet"
                    >
                        <span>查看我的代金券 (My Tickets)</span>
                    </a>
                </div>
            </div>
        </section>
    );
});
