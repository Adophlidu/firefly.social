'use client';

import { polymarketEventPath } from '@dimensiondev/campaign/polymarket/paths';
import { cn } from '@dimensiondev/utils/cn';
import { useLocale, useTranslations } from 'next-intl';
import { memo } from 'react';

import { TeamLogo } from '#/app/cs2/components/Bracket/TeamLogo.js';
import { FireflyLink } from '#/app/cs2/components/FireflyLink.js';
import type { BracketMatch, BracketTeam } from '#/app/cs2/services/bracket/types.js';

function WinnerCheck() {
    return (
        <span aria-hidden className="bg-cs2-red flex size-4 shrink-0 items-center justify-center rounded-[2px]">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="m2 5.2 2 2L8 3" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </span>
    );
}

interface SideProps {
    team: BracketTeam;
    finished: boolean;
    align: 'left' | 'right';
}

function Side({ team, finished, align }: SideProps) {
    const lost = finished && !team.winner;
    const won = finished && team.winner;
    return (
        <div
            className={cn('flex items-center gap-1', align === 'left' ? 'justify-end' : 'flex-row-reverse justify-end')}
        >
            {won ? <WinnerCheck /> : null}
            <span
                className={cn(
                    'font-display text-xs font-medium whitespace-nowrap uppercase',
                    team.id === null ? 'text-cs2-faint' : lost ? 'text-[#4b5563]' : 'text-white',
                )}
            >
                {team.name}
            </span>
            <TeamLogo
                teamId={team.id}
                logo={team.logo}
                name={team.name}
                size={18}
                className={cn(lost ? 'opacity-30' : null)}
            />
        </div>
    );
}

interface MatchCenterProps {
    match: BracketMatch;
    pending: boolean;
    locale: string;
    liveLabel: string;
    vsLabel: string;
}

/** Middle label: LIVE, a dash once finished, the kickoff date and time once both teams are set, else VS. */
function MatchCenter({ match, pending, locale, liveLabel, vsLabel }: MatchCenterProps) {
    const base = 'font-display w-8 shrink-0 text-center font-bold';
    if (match.status === 'live') return <span className={cn(base, 'text-cs2-red text-[11px]')}>{liveLabel}</span>;
    if (match.status === 'finished') return <span className={cn(base, 'text-[11px] text-white')}>–</span>;
    if (pending || !match.beginAt)
        return <span className={cn(base, 'text-[11px]', pending ? 'text-cs2-faint' : 'text-cs2-gold')}>{vsLabel}</span>;

    const date = new Date(match.beginAt);
    return (
        <time dateTime={match.beginAt} className={cn(base, 'text-cs2-gold flex flex-col text-[9px] leading-[10px]')}>
            <span>{new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric' }).format(date)}</span>
            <span>
                {new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)}
            </span>
        </time>
    );
}

interface SwissMatchRowProps {
    match: BracketMatch;
    onOpen: (slug: string) => void;
}

/** One match line in a Swiss pool: equal side columns keep the time centered; winner half tinted red and ticked once finished. */
export const SwissMatchRow = memo(function SwissMatchRow({ match, onOpen }: SwissMatchRowProps) {
    const t = useTranslations('cs2.bracket');
    const locale = useLocale();
    const finished = match.status === 'finished';
    const [left, right] = match.teams;
    const clickable = !!match.slug;
    // Either side still TBD: the pairing is not set yet.
    const pending = left.id === null || right.id === null;

    return (
        <FireflyLink
            path={match.slug ? polymarketEventPath(match.slug) : null}
            onOpen={() => match.slug && onOpen(match.slug)}
            className={cn(
                'relative grid h-6 w-full grid-cols-[1fr_auto_1fr] items-center gap-1.5 border-t border-dashed border-[#334155] px-2 text-left first-of-type:border-t-0',
                finished && left.winner ? 'bg-linear-to-r from-[rgba(230,16,29,0.45)] to-transparent to-50%' : null,
                finished && right.winner ? 'bg-linear-to-l from-[rgba(230,16,29,0.45)] to-transparent to-50%' : null,
                clickable ? 'hover:bg-white/5' : null,
            )}
        >
            <Side team={left} finished={finished} align="left" />
            <MatchCenter match={match} pending={pending} locale={locale} liveLabel={t('live')} vsLabel={t('vs')} />
            <Side team={right} finished={finished} align="right" />
        </FireflyLink>
    );
});
