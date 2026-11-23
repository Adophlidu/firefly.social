'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { TeamLogo } from '#/components/Cs2/Bracket/TeamLogo.js';
import type { BracketMatch, BracketTeam } from '#/services/bracket/types.js';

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
            className={cn(
                'flex min-w-0 flex-1 items-center gap-1',
                align === 'left' ? 'justify-end' : 'flex-row-reverse justify-end',
            )}
        >
            {won ? <WinnerCheck /> : null}
            <span
                className={cn(
                    'font-display truncate text-xs font-medium uppercase',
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

interface SwissMatchRowProps {
    match: BracketMatch;
    onOpen: (slug: string) => void;
}

/** One match line in a Swiss pool: winner half tinted red and ticked once finished. */
export const SwissMatchRow = memo(function SwissMatchRow({ match, onOpen }: SwissMatchRowProps) {
    const t = useTranslations('cs2.bracket');
    const finished = match.status === 'finished';
    const [left, right] = match.teams;
    const clickable = !!match.slug;
    // Either side still TBD: the pairing is not set yet.
    const pending = left.id === null || right.id === null;

    return (
        <button
            type="button"
            disabled={!clickable}
            onClick={() => match.slug && onOpen(match.slug)}
            className={cn(
                'relative flex h-6 w-full items-center gap-1.5 border-t border-dashed border-[#334155] px-2 text-left first-of-type:border-t-0 disabled:cursor-default',
                finished && left.winner ? 'bg-linear-to-r from-[rgba(230,16,29,0.45)] to-transparent to-50%' : null,
                finished && right.winner ? 'bg-linear-to-l from-[rgba(230,16,29,0.45)] to-transparent to-50%' : null,
                clickable ? 'hover:bg-white/5' : null,
            )}
        >
            <Side team={left} finished={finished} align="left" />
            <span
                className={cn(
                    'font-display w-6 shrink-0 text-center text-[11px] font-bold',
                    match.status === 'live'
                        ? 'text-cs2-red'
                        : finished
                          ? 'text-white'
                          : pending
                            ? 'text-cs2-faint'
                            : 'text-cs2-gold',
                )}
            >
                {match.status === 'live' ? t('live') : finished ? '–' : t('vs')}
            </span>
            <Side team={right} finished={finished} align="right" />
        </button>
    );
});
