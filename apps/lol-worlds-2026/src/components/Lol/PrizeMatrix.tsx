'use client';

import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { SectionHeader } from '#/components/Lol/SectionHeader.js';

/**
 * Prize matrix — 4 tier cards (1st / 2nd / 3rd / 4th–10th + bounties).
 * Static content: amounts and share come from the campaign spec; card anatomy
 * (tier label + share badge, big title, guarantee line, bullet list, footer
 * tag) follows the Figma module 3.
 */

interface PrizeBullet {
    icon: 'trophy' | 'sbt' | 'gift' | 'fee' | 'skin' | 'data' | 'volume' | 'winrate' | 'referral';
    text: string;
}

function BulletIcon({ kind }: { kind: PrizeBullet['icon'] }) {
    const common = {
        width: 14,
        height: 14,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true as const,
    };
    switch (kind) {
        case 'trophy':
            return (
                <svg {...common}>
                    <path
                        d="M4 2h8v3a4 4 0 0 1-8 0V2ZM4 3H2v1a3 3 0 0 0 2.5 2.96M12 3h2v1a3 3 0 0 1-2.5 2.96M8 9v3M5.5 14h5"
                        stroke="#00dbe9"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            );
        case 'sbt':
            return (
                <svg {...common}>
                    <circle cx="8" cy="5.5" r="2.5" stroke="#00dbe9" strokeWidth="1.3" />
                    <path
                        d="M3.5 13.5c.6-2.2 2.3-3.5 4.5-3.5s3.9 1.3 4.5 3.5"
                        stroke="#00dbe9"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                    />
                </svg>
            );
        case 'gift':
            return (
                <svg {...common}>
                    <rect x="2.5" y="6" width="11" height="7.5" rx="1" stroke="#00dbe9" strokeWidth="1.3" />
                    <path
                        d="M2.5 8.5h11M8 6v7.5M8 6C6.8 6 4.8 5.7 4.8 4S7 2.8 8 6Zm0 0c1.2 0 3.2-.3 3.2-2S9 2.8 8 6Z"
                        stroke="#00dbe9"
                        strokeWidth="1.3"
                        strokeLinejoin="round"
                    />
                </svg>
            );
        case 'fee':
            return (
                <svg {...common}>
                    <circle cx="8" cy="8" r="5.5" stroke="#00dbe9" strokeWidth="1.3" />
                    <path
                        d="M8 5v6M6 6.6h3.2a1.4 1.4 0 0 1 0 2.8H6.8"
                        stroke="#00dbe9"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                    />
                </svg>
            );
        case 'skin':
            return (
                <svg {...common}>
                    <path
                        d="M3 3h10v7H3zM3 10h10v3H3zM6 5.5h1.5M6 7h1"
                        stroke="#00dbe9"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                    />
                </svg>
            );
        case 'data':
            return (
                <svg {...common}>
                    <rect x="2.5" y="3" width="11" height="10" rx="1" stroke="#00dbe9" strokeWidth="1.3" />
                    <path d="M5 6h6M5 8.5h6M5 11h3" stroke="#00dbe9" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
            );
        case 'volume':
            return (
                <svg {...common}>
                    <path
                        d="M3 13V8m3.5 5V4m3.5 9V6m3.5 7V3"
                        stroke="#00dbe9"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                    />
                </svg>
            );
        case 'winrate':
            return (
                <svg {...common}>
                    <circle cx="8" cy="8" r="5.5" stroke="#00dbe9" strokeWidth="1.3" />
                    <path d="M8 8l2.5-2.5" stroke="#00dbe9" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
            );
        case 'referral':
            return (
                <svg {...common}>
                    <circle cx="5.5" cy="5.5" r="2.2" stroke="#00dbe9" strokeWidth="1.3" />
                    <circle cx="11" cy="6.5" r="1.8" stroke="#00dbe9" strokeWidth="1.3" />
                    <path
                        d="M2.5 13c.5-1.8 1.6-2.8 3-2.8s2.5 1 3 2.8M9.5 12.5c.3-1 1-1.7 1.5-1.7s1.4.6 1.7 1.7"
                        stroke="#00dbe9"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                    />
                </svg>
            );
    }
}

interface PrizeCardData {
    /** Tier label, e.g. "🥇 1ST PLACE". */
    tier: string;
    /** Accent text color for the tier label + guarantee amount. */
    accent: string;
    /** Badge next to the tier label, e.g. "35% 总池占比". */
    badge: string;
    /** Big title. */
    title: string;
    /** Guarantee line under the title (accent on the amount via {amount}). */
    guaranteePrefix: string;
    guaranteeAmount: string;
    guaranteeSuffix: string;
    bullets: PrizeBullet[];
    /** Full-width footer tag. */
    footer: string;
    /** Champion gets the blue footer treatment. */
    highlight?: boolean;
}

export const PrizeMatrix = memo(function PrizeMatrix() {
    const t = useTranslations('lol.prize');

    const cards: PrizeCardData[] = [
        {
            tier: t('first.tier'),
            accent: '#00dbe9',
            badge: t('first.badge'),
            title: t('first.title'),
            guaranteePrefix: t('first.guaranteePrefix'),
            guaranteeAmount: '$3,000',
            guaranteeSuffix: t('first.guaranteeSuffix'),
            bullets: [
                { icon: 'sbt', text: t('first.bullet1') },
                { icon: 'gift', text: t('first.bullet2') },
                { icon: 'trophy', text: t('first.bullet3') },
            ],
            footer: t('first.footer'),
            highlight: true,
        },
        {
            tier: t('second.tier'),
            accent: '#e4b5ff',
            badge: t('second.badge'),
            title: t('second.title'),
            guaranteePrefix: t('second.guaranteePrefix'),
            guaranteeAmount: '$1,500',
            guaranteeSuffix: t('second.guaranteeSuffix'),
            bullets: [
                { icon: 'sbt', text: t('second.bullet1') },
                { icon: 'gift', text: t('second.bullet2') },
                { icon: 'fee', text: t('second.bullet3') },
            ],
            footer: t('second.footer'),
        },
        {
            tier: t('third.tier'),
            accent: '#bbc3ff',
            badge: t('third.badge'),
            title: t('third.title'),
            guaranteePrefix: t('third.guaranteePrefix'),
            guaranteeAmount: '$800',
            guaranteeSuffix: t('third.guaranteeSuffix'),
            bullets: [
                { icon: 'sbt', text: t('third.bullet1') },
                { icon: 'skin', text: t('third.bullet2') },
                { icon: 'data', text: t('third.bullet3') },
            ],
            footer: t('third.footer'),
        },
        {
            tier: t('fourth.tier'),
            accent: '#c4c5da',
            badge: t('fourth.badge'),
            title: t('fourth.title'),
            guaranteePrefix: t('fourth.guaranteePrefix'),
            guaranteeAmount: '$200',
            guaranteeSuffix: t('fourth.guaranteeSuffix'),
            bullets: [
                { icon: 'volume', text: t('fourth.bullet1') },
                { icon: 'winrate', text: t('fourth.bullet2') },
                { icon: 'referral', text: t('fourth.bullet3') },
            ],
            footer: t('fourth.footer'),
        },
    ];

    return (
        <section className="flex w-full flex-col gap-4">
            <SectionHeader
                title={t('title')}
                right={
                    <div className="flex items-center gap-2 rounded-[2px] border border-[rgba(68,70,87,0.6)] px-3 py-[5px]">
                        <span className="font-space-grotesk text-[10px] font-bold tracking-[1.3px] text-[#c4c5da] uppercase sm:text-[11px]">
                            {t('poolLabel')}
                        </span>
                        <span className="font-space-grotesk text-[13px] font-bold tracking-[0.52px] text-[#00dbe9] sm:text-[15px]">
                            {t('poolAmount')}
                        </span>
                    </div>
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((card) => (
                    <div
                        key={card.tier}
                        className="flex flex-1 flex-col gap-4 overflow-hidden rounded-[8px] bg-[#1b1f30] p-6 shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)]"
                    >
                        <div className="flex flex-col gap-1">
                            <div className="flex w-full items-center justify-between">
                                <span
                                    className="font-anton text-[22px] leading-[26px] tracking-[1.1px]"
                                    style={{ color: card.accent }}
                                >
                                    {card.tier}
                                </span>
                                <span className="font-space-grotesk rounded-[2px] bg-[#25293b] px-1 py-[2px] text-[10px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                                    {card.badge}
                                </span>
                            </div>
                            <span className="pt-1 text-[26px] leading-10 font-medium tracking-[1.28px] text-[#dee1fa] uppercase sm:text-[32px]">
                                {card.title}
                            </span>
                            <span
                                className="font-space-grotesk text-[13px] leading-4 font-bold tracking-[1.04px]"
                                style={{ color: card.accent }}
                            >
                                {card.guaranteePrefix}
                                <span className="text-[#7df4ff]">{card.guaranteeAmount}</span>
                                {card.guaranteeSuffix}
                            </span>
                        </div>

                        <ul className="flex flex-col gap-1 py-2">
                            {card.bullets.map((bullet) => (
                                <li key={bullet.text} className="flex items-start gap-[6px]">
                                    <span className="mt-[3px] shrink-0">
                                        <BulletIcon kind={bullet.icon} />
                                    </span>
                                    <span className="text-[12px] leading-[18px] text-[#dee1fa]">{bullet.text}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="w-full pt-1">
                            <div
                                className={`flex w-full items-center justify-center rounded-[2px] py-[6px] ${
                                    card.highlight ? 'bg-[#2547ff]' : 'bg-[#25293b]'
                                }`}
                            >
                                <span
                                    className={`font-space-grotesk text-[11px] font-bold tracking-[0.55px] uppercase ${
                                        card.highlight ? 'text-[#d9dcff]' : 'text-[#dee1fa]'
                                    }`}
                                >
                                    {card.footer}
                                </span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
});
