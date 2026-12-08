'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { SectionHeader } from '#/app/lol-worlds/components/SectionHeader.js';

/**
 * Prize matrix — the finalized 7-prize campaign structure: 4 cards on the
 * first row (grand prize / leaderboard / lifeline / win streak), 3 on the
 * second (daily draw / can't stop winning / comeback). Card anatomy (label +
 * badge, big title, subtitle, bullets) follows the Figma module 3 update.
 */

/** One stroked path per glyph, verbatim from the Figma icon set. */
const BULLET_ICONS = {
    target: {
        viewBox: '0 0 16.2 15.2',
        d: 'M15.6 7.6C15.6 9.45652 14.8098 11.237 13.4033 12.5497C11.9968 13.8625 10.0891 14.6 8.1 14.6C6.11088 14.6 4.20322 13.8625 2.7967 12.5497C1.39018 11.237 0.6 9.45652 0.6 7.6C0.6 5.74348 1.39018 3.96301 2.7967 2.65025C4.20322 1.3375 6.11088 0.6 8.1 0.6C10.0891 0.6 11.9968 1.3375 13.4033 2.65025C14.8098 3.96301 15.6 5.74348 15.6 7.6ZM12.6 7.6C12.6 8.71391 12.1259 9.7822 11.282 10.5698C10.4381 11.3575 9.29347 11.8 8.1 11.8C6.90653 11.8 5.76193 11.3575 4.91802 10.5698C4.07411 9.7822 3.6 8.71391 3.6 7.6C3.6 6.48609 4.07411 5.4178 4.91802 4.63015C5.76193 3.8425 6.90653 3.4 8.1 3.4C9.29347 3.4 10.4381 3.8425 11.282 4.63015C12.1259 5.4178 12.6 6.48609 12.6 7.6ZM9.6 7.6C9.6 7.9713 9.44196 8.3274 9.16066 8.58995C8.87936 8.8525 8.49782 9 8.1 9C7.70218 9 7.32064 8.8525 7.03934 8.58995C6.75804 8.3274 6.6 7.9713 6.6 7.6C6.6 7.2287 6.75804 6.8726 7.03934 6.61005C7.32064 6.3475 7.70218 6.2 8.1 6.2C8.49782 6.2 8.87936 6.3475 9.16066 6.61005C9.44196 6.8274 9.6 7.2287 9.6 7.6Z',
    },
    trophy: {
        viewBox: '0 0 16.2 16.2',
        d: 'M3.93333 2.26667H0.6V4.76667C0.6 7.26667 2.26667 8.1 4.76667 8.1M12.2667 2.26667H15.6V4.76667C15.6 7.26667 13.9333 8.1 11.4333 8.1M8.1 10.6V15.6M3.93333 15.6H12.2667M3.93333 0.6H12.2667V5.6C12.2667 11.4333 3.93333 11.4333 3.93333 5.6V0.6Z',
    },
    noStacking: {
        viewBox: '0 0 16.2002 13.2',
        d: 'M0.600159 6.88576L7.70542 9.7429L14.8107 6.88576M0.600159 9.7429L7.70542 12.6L14.8107 9.7429M0.600159 0.600043L15.6002 11.4572M0.600159 4.02862L7.70542 1.17147L14.8107 4.02862L7.70542 6.88576L0.600159 4.02862Z',
    },
    podium: {
        viewBox: '0 0 16.2 17.2',
        d: 'M1.35 16.6V7.18824H5.85V16.6V0.6H10.35V16.6V10.0118H14.85V16.6M0.6 16.6H15.6',
    },
    ranking: {
        viewBox: '0 0 16.2 16.2',
        d: 'M0.6 15.6V9.76667H4.35V15.6M6.225 15.6V5.6H9.975V15.6M11.85 15.6V0.6H15.6V15.6',
    },
    splitPrize: {
        viewBox: '0 0 16.2 13.2',
        d: 'M8.1 12.6V6.28421M8.1 6.28421L2.26667 1.86316M8.1 6.28421L13.9333 1.86316M0.6 4.38947V0.6H5.6M10.6 0.6H15.6V4.38947',
    },
    bolt: {
        viewBox: '0 0 16.2 16.2',
        d: 'M9.03751 0.600022L0.600013 9.60002H7.16251L6.22501 15.6L15.6 5.85002H9.03751V0.600022Z',
    },
    lowPoints: {
        viewBox: '0 0 16.2 15.2',
        d: 'M2.85002 0.6V11.8M5.10002 9L2.85002 11.8L0.600021 9M7.35002 3.4H15.6M7.35002 9H12.6M7.35002 14.6H10.35',
    },
    person: {
        viewBox: '0 0 16.2 15.2',
        d: 'M0.6 14.6V12.5C0.6 8.3 11.6526 8.3 11.6526 12.5V14.6M14.0211 9L15.6 7.6V14.6M10.8632 3.4C10.8632 4.14261 10.5305 4.8548 9.93823 5.3799C9.34601 5.905 8.54279 6.2 7.70526 6.2C6.86774 6.2 6.06451 5.905 5.47229 5.3799C4.88007 4.8548 4.54737 4.14261 4.54737 3.4C4.54737 2.65739 4.88007 1.9452 5.47229 1.4201C6.06451 0.894999 6.86774 0.6 7.70526 0.6C8.54279 0.6 9.34601 0.894999 9.93823 1.4201C10.5305 1.9452 10.8632 2.65739 10.8632 3.4Z',
    },
    flame: {
        viewBox: '0 0 16.2 16.2001',
        d: 'M8.1 0.60006C9.975 4.88577 15.6 5.60006 15.6 9.88577C15.6 11.4013 14.8098 12.8547 13.4033 13.9264C11.9968 14.998 10.0891 15.6001 8.1 15.6001C6.11088 15.6001 4.20322 14.998 2.7967 13.9264C1.39018 12.8547 0.6 11.4013 0.6 9.88577C0.6 7.02863 3.4125 4.88577 4.35 3.4572C4.35 7.02863 8.1 7.02863 8.1 0.60006Z',
    },
    tag: {
        viewBox: '0 0 16.2 16.2',
        d: 'M0.6 0.6H7.70526L15.6 8.49474L8.49474 15.6L0.6 7.70526V0.6ZM4.54737 3.75789C4.54737 3.96728 4.46419 4.16808 4.31614 4.31614C4.16808 4.46419 3.96728 4.54737 3.75789 4.54737C3.54851 4.54737 3.34771 4.46419 3.19965 4.31614C3.0516 4.16808 2.96842 3.96728 2.96842 3.75789C2.96842 3.54851 3.0516 3.34771 3.19965 3.19965C3.34771 3.0516 3.54851 2.96842 3.75789 2.96842C3.96728 2.96842 4.16808 3.0516 4.31614 3.19965C4.46419 3.34771 4.54737 3.54851 4.54737 3.75789Z',
    },
    lock: {
        viewBox: '0 0 16.2 17.2',
        d: 'M3.1 7.45714V5.17143C3.1 3.95901 3.62678 2.79625 4.56447 1.93894C5.50215 1.08163 6.77392 0.6 8.1 0.6C9.42608 0.6 10.6979 1.08163 11.6355 1.93894C12.5732 2.79625 13.1 3.95901 13.1 5.17143V7.45714M8.1 11.2667V13.5524M0.6 7.45714H15.6V16.6H0.6V7.45714Z',
    },
    calendar: {
        viewBox: '0 0 16.2 15.2',
        d: 'M3.93333 0.6V4.8M12.2667 0.6V4.8M0.6 6.2H15.6M3.93333 9H6.43333M9.76667 9H12.2667M3.93333 11.8H6.43333M9.76667 11.8H12.2667M0.6 2.7H15.6V14.6H0.6V2.7Z',
    },
    check: {
        viewBox: '0 0 16.2 16.2',
        d: 'M14.8105 7.26668V15.6H0.6V0.60001H9.28421M4.54737 6.43334L7.70526 9.76668L15.6 0.60001',
    },
    gift: {
        viewBox: '0 0 16.2 13.1995',
        d: 'M2.1 7.22282V12.5995H14.1V7.22282M8.1 4.23577V12.5995M8.1 4.23577C1.35 4.83318 1.35 0.0539051 4.35 0.651315C6.6 0.651315 8.1 4.23577 8.1 4.23577ZM8.1 4.23577C14.85 4.83318 14.85 0.0539051 11.85 0.651315C9.6 0.651315 8.1 4.23577 8.1 4.23577ZM0.6 4.23577H15.6V7.22282H0.6V4.23577Z',
    },
    calendarCheck: {
        viewBox: '0 0 16.2 17.2',
        d: 'M3.93333 0.6V5.4M12.2667 0.6V5.4M0.6 7H15.6M3.93333 11.8L7.26667 14.2L12.2667 9.4M0.6 3H15.6V16.6H0.6V3Z',
    },
    trendUp: {
        viewBox: '0 0 16.2001 16.2001',
        d: 'M0.600052 15.6L5.85005 8.1L8.85005 12.3857L15.6001 0.6M15.6001 8.1V0.6H10.3501',
    },
    medal: {
        viewBox: '0 0 16.2 16.2',
        d: 'M3.81429 0.600001L8.1 5.1L12.3857 0.600001M4.88571 10.35L7.02857 11.85L11.3143 8.1M15.6 10.35C15.6 11.7424 14.8098 13.0777 13.4033 14.0623C11.9968 15.0469 10.0891 15.6 8.1 15.6C6.11088 15.6 4.20322 15.0469 2.7967 14.0623C1.39018 13.0777 0.6 11.7424 0.6 10.35C0.6 8.95761 1.39018 7.62226 2.7967 6.63769C4.20322 5.65312 6.11088 5.1 8.1 5.1C10.0891 5.1 11.9968 5.65312 13.4033 6.63769C14.8098 7.62226 15.6 8.95761 15.6 10.35Z',
    },
    return: {
        viewBox: '0 0 16.2002 16.2',
        d: 'M0.600162 5.475C1.23548 3.8284 2.44786 2.4502 4.02562 1.58103C5.60339 0.711867 7.44628 0.406964 9.23255 0.719559C11.0188 1.03215 12.6349 1.94239 13.7988 3.29133C14.9626 4.64027 15.6002 6.34221 15.6002 8.1C15.6002 9.85778 14.9626 11.5597 13.7988 12.9087C12.6349 14.2576 11.0188 15.1678 9.23255 15.4804C7.44628 15.793 5.60339 15.4881 4.02562 14.619C2.44786 13.7498 1.23548 12.3716 0.600162 10.725M5.24712 5.475H0.600162V0.975012M10.6686 9.97499L7.5706 6.975L4.47263 9.97499M7.5706 6.975V13.725',
    },
    flag: {
        viewBox: '0 0 16.2001 15.1994',
        d: 'M0.600118 14.5994V1.14552C5.89424 -0.978774 9.42365 3.97792 15.6001 1.14552V8.93461C9.42365 11.767 5.89424 6.10221 0.600118 8.93461',
    },
} as const;

type BulletIconKind = keyof typeof BULLET_ICONS;

function BulletIcon({ kind, color }: { kind: BulletIconKind; color: string }) {
    const spec = BULLET_ICONS[kind];
    return (
        <svg width={15} height={15} viewBox={spec.viewBox} fill="none" aria-hidden="true" className="w-[15px] shrink-0">
            <path d={spec.d} stroke={color} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

/** Label / subtitle / bullet-icon tints per card family, from Figma. */
const CYAN_PALETTE = { label: '#00dbe9', subtitle: '#7df4ff', icon: '#bbc3ff' };
const VIOLET_PALETTE = { label: '#e4b5ff', subtitle: '#e4b5ff', icon: '#e4b5ff' };
const PERIWINKLE_PALETTE = { label: '#bbc3ff', subtitle: '#bbc3ff', icon: '#bbc3ff' };
const SILVER_PALETTE = { label: '#c4c5da', subtitle: '#c4c5da', icon: '#c4c5da' };

type PrizeCardPalette = typeof CYAN_PALETTE;

interface PrizeCardData {
    /** i18n key under `lol.prize` holding label / badge / title / subtitle / bulletN. */
    key: 'grandPrize' | 'leaderboard' | 'lifeline' | 'winStreak' | 'dailyDraw' | 'cantStopWinning' | 'comeback';
    palette: PrizeCardPalette;
    /** Leading card of each row carries the drop shadow in the design. */
    featured?: boolean;
    /** One icon per bullet, in order. */
    icons: BulletIconKind[];
}

const PRIZE_ROWS: PrizeCardData[][] = [
    [
        { key: 'grandPrize', palette: CYAN_PALETTE, featured: true, icons: ['target', 'trophy', 'noStacking'] },
        { key: 'leaderboard', palette: VIOLET_PALETTE, icons: ['podium', 'ranking', 'splitPrize'] },
        { key: 'lifeline', palette: PERIWINKLE_PALETTE, icons: ['bolt', 'lowPoints', 'person'] },
        { key: 'winStreak', palette: SILVER_PALETTE, icons: ['flame', 'tag', 'lock'] },
    ],
    [
        { key: 'dailyDraw', palette: CYAN_PALETTE, featured: true, icons: ['calendar', 'check', 'gift'] },
        { key: 'cantStopWinning', palette: VIOLET_PALETTE, icons: ['calendarCheck', 'trendUp', 'medal'] },
        { key: 'comeback', palette: PERIWINKLE_PALETTE, icons: ['return', 'flag'] },
    ],
];

function PrizeCard({ card }: { card: PrizeCardData }) {
    const t = useTranslations('lol.prize');

    return (
        <div
            className={cn('flex flex-col gap-[30px] rounded-[8px] bg-[#1b1f30] p-6', {
                'shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)]': Boolean(card.featured),
            })}
        >
            <div className="flex flex-col gap-1">
                <div className="flex w-full items-center justify-between">
                    <span
                        className="font-anton text-[22px] leading-[26px] tracking-[1.1px]"
                        style={{ color: card.palette.label }}
                    >
                        {t(`${card.key}.label`)}
                    </span>
                    <span className="font-space-grotesk rounded-[2px] bg-[#25293b] px-1 py-[2px] text-[10px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                        {t(`${card.key}.badge`)}
                    </span>
                </div>
                <span className="pt-1 text-[26px] leading-10 font-medium tracking-[1.28px] text-[#dee1fa] sm:text-[32px]">
                    {t(`${card.key}.title`)}
                </span>
                <span
                    className="font-space-grotesk text-[13px] leading-4 font-bold tracking-[1.04px]"
                    style={{ color: card.palette.subtitle }}
                >
                    {t(`${card.key}.subtitle`)}
                </span>
            </div>

            <ul className="flex flex-col gap-[4px] py-2">
                {card.icons.map((icon, index) => (
                    <li key={icon} className="flex items-start gap-[4px]">
                        <BulletIcon kind={icon} color={card.palette.icon} />
                        <span className="text-[12px] leading-[18px] text-[#dee1fa]">
                            {t(`${card.key}.bullet${index + 1}`)}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export const PrizeMatrix = memo(function PrizeMatrix() {
    const t = useTranslations('lol.prize');

    return (
        <section className="flex w-full flex-col gap-6">
            <SectionHeader
                title={t('title')}
                right={
                    <div className="flex items-center gap-[4px] rounded-[4px] bg-[#1b1f30] px-4 py-[4px]">
                        <span className="font-space-grotesk text-[10px] font-bold tracking-[1.4px] text-[#c4c5da] uppercase">
                            {t('poolLabel')}
                        </span>
                        {/* Design: the amount is the Anton cyan anchor of the pill. */}
                        <span className="font-anton text-[22px] leading-[26px] tracking-[1.1px] text-[#7df4ff]">
                            {t('poolAmount')}
                        </span>
                    </div>
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {PRIZE_ROWS[0].map((card) => (
                    <PrizeCard key={card.key} card={card} />
                ))}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {PRIZE_ROWS[1].map((card) => (
                    <PrizeCard key={card.key} card={card} />
                ))}
            </div>
        </section>
    );
});
