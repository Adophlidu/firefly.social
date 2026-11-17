'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { TeamLogo } from '#/components/Cs2/Bracket/TeamLogo.js';
import { useOpenMatch } from '#/components/Cs2/Bracket/useOpenMatch.js';
import type { BracketMatch, BracketTeam, PlayoffRound } from '#/services/bracket/types.js';

function TeamRow({ team, match }: { team: BracketTeam; match: BracketMatch }) {
    const finished = match.status === 'finished';
    const won = finished && team.winner;
    const lost = finished && !team.winner;
    return (
        <div className={cn('flex h-12 items-stretch', lost ? 'bg-[#8c8b88]' : 'bg-[#dcdbd7]')}>
            <span className="flex w-12 shrink-0 items-center justify-center bg-[#222]">
                <TeamLogo logo={team.logo} name={team.name} size={30} />
            </span>
            <span
                className={cn(
                    'font-display flex min-w-0 flex-1 items-center truncate px-3 text-xl font-bold uppercase',
                    team.id === null ? 'text-[#6b7280]' : 'text-[#111]',
                )}
            >
                {team.name}
            </span>
            <span
                className={cn(
                    'font-display flex w-12 shrink-0 items-center justify-center text-lg font-bold',
                    won ? 'bg-[#d32f2f] text-white' : 'bg-black text-white',
                )}
            >
                {team.score ?? ''}
            </span>
        </div>
    );
}

function PlayoffMatch({ match, onOpen }: { match: BracketMatch; onOpen: (slug: string) => void }) {
    return (
        <button
            type="button"
            disabled={!match.slug}
            onClick={() => match.slug && onOpen(match.slug)}
            className="flex w-full flex-col gap-1 text-left enabled:hover:opacity-90 disabled:cursor-default"
        >
            <TeamRow team={match.teams[0]} match={match} />
            <TeamRow team={match.teams[1]} match={match} />
        </button>
    );
}

/** Quarterfinals → Semifinals → Grand Final, all BO3. */
export const PlayoffsView = memo(function PlayoffsView({ rounds }: { rounds: PlayoffRound[] }) {
    const t = useTranslations('cs2.bracket');
    const onOpen = useOpenMatch();
    const titles: Record<PlayoffRound['key'], string> = {
        quarterfinals: t('quarterfinals'),
        semifinals: t('semifinals'),
        final: t('grandFinal'),
    };

    return (
        <div className="cs2-scroll-x overflow-x-auto">
            <div className="grid min-w-[840px] grid-cols-3 gap-10">
                {rounds.map((round) => (
                    <div key={round.key} className="flex flex-col">
                        <h3 className="font-display text-cs2-text mb-4 border-b border-[rgba(30,41,59,0.8)] pb-3 text-center text-base font-medium tracking-[0.1em] uppercase">
                            {titles[round.key]}
                        </h3>
                        <div className="flex flex-1 flex-col justify-around gap-6">
                            {round.matches.map((match) => (
                                <PlayoffMatch key={match.id} match={match} onOpen={onOpen} />
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
});
