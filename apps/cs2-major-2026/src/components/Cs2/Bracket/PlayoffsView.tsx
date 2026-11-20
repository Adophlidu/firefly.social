'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo, useRef } from 'react';

import { BracketConnectors, type ConnectorEdge } from '#/components/Cs2/Bracket/BracketConnectors.js';
import { TeamLogo } from '#/components/Cs2/Bracket/TeamLogo.js';
import { useOpenMatch } from '#/components/Cs2/Bracket/useOpenMatch.js';
import type { BracketMatch, BracketTeam, PlayoffRound } from '#/services/bracket/types.js';

/** Stage 3 seeds per quarterfinal, top slot first. */
const QUARTERFINAL_SEEDS: Array<[number, number]> = [
    [1, 8],
    [4, 5],
    [2, 7],
    [3, 6],
];

/** Vertical position of each match in the 326px-tall Figma bracket. */
const TOPS = {
    quarterfinals: [8, 88, 168, 248],
    semifinals: [48, 208],
    final: [128],
    thirdPlace: [248],
} as const;

const EDGES: ConnectorEdge[] = [
    { from: 'qf-0', to: ['sf-0'] },
    { from: 'qf-1', to: ['sf-0'] },
    { from: 'qf-2', to: ['sf-1'] },
    { from: 'qf-3', to: ['sf-1'] },
    { from: 'sf-0', to: ['final-0'] },
    { from: 'sf-1', to: ['final-0'] },
    { from: 'final-0', to: ['champion'] },
];

function ShieldTile({ team, className }: { team: BracketTeam | null; className?: string }) {
    return (
        <span className={cn('bg-cs2-red flex w-7 shrink-0 items-center justify-center', className)}>
            {team?.logo ? (
                <TeamLogo teamId={team.id} logo={team.logo} name={team.name} size={20} />
            ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                        d="M12 2.5 4 5.5v6.2c0 4.6 3.3 8.6 8 9.8 4.7-1.2 8-5.2 8-9.8V5.5l-8-3Z"
                        stroke="#fff"
                        strokeWidth={1.6}
                    />
                    <path d="M9 9.5h6M12 7v9" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
                </svg>
            )}
        </span>
    );
}

function TeamRow({ team, placeholder, match }: { team: BracketTeam; placeholder: string; match: BracketMatch }) {
    const finished = match.status === 'finished';
    const known = team.id !== null;
    const lost = finished && !team.winner;
    return (
        <div className="flex h-[27px] gap-px">
            <ShieldTile team={known ? team : null} />
            <span
                className={cn(
                    'font-display flex min-w-0 flex-1 items-center truncate px-1.5 text-sm font-bold text-[#2a2a2a] uppercase',
                    lost ? 'bg-[#8c8b88]' : 'bg-[#dcdbd7]',
                )}
            >
                {known ? team.name : placeholder}
            </span>
            <span
                className={cn(
                    'font-display flex w-7 shrink-0 items-center justify-center text-sm font-bold text-white',
                    finished && team.winner ? 'bg-cs2-red' : 'bg-black',
                )}
            >
                {team.score ?? '–'}
            </span>
        </div>
    );
}

interface MatchProps {
    node: string;
    match: BracketMatch;
    placeholders: [string, string];
    top: number;
    onOpen: (slug: string) => void;
}

function PlayoffMatch({ node, match, placeholders, top, onOpen }: MatchProps) {
    return (
        <button
            type="button"
            data-node={node}
            disabled={!match.slug}
            onClick={() => match.slug && onOpen(match.slug)}
            style={{ top }}
            className="absolute inset-x-0 flex flex-col gap-[3px] text-left enabled:hover:opacity-90 disabled:cursor-default"
        >
            <TeamRow team={match.teams[0]} placeholder={placeholders[0]} match={match} />
            <TeamRow team={match.teams[1]} placeholder={placeholders[1]} match={match} />
        </button>
    );
}

/** Quarterfinals → Semifinals → Grand Final → Champions, plus the 3rd place decider. */
export const PlayoffsView = memo(function PlayoffsView({ rounds }: { rounds: PlayoffRound[] }) {
    const t = useTranslations('cs2.bracket');
    const onOpen = useOpenMatch();
    const panelRef = useRef<HTMLDivElement>(null);

    const round = (key: PlayoffRound['key']) => rounds.find((item) => item.key === key)?.matches ?? [];
    const finalMatch = round('final')[0];
    const champion = finalMatch?.status === 'finished' ? finalMatch.teams.find((team) => team.winner) : undefined;

    const headers = [t('quarterfinals'), t('semifinals'), t('grandFinal'), t('champions')];

    return (
        <div className="cs2-scroll-x overflow-x-auto">
            <div className="min-w-[1080px]">
                <div className="mb-8 grid grid-cols-4 gap-[30px] border-b border-[rgba(30,41,59,0.8)] pb-3">
                    {headers.map((header) => (
                        <h3
                            key={header}
                            className="font-display text-cs2-text text-center text-base font-medium tracking-[0.1em] uppercase"
                        >
                            {header}
                        </h3>
                    ))}
                </div>
                <div ref={panelRef} className="relative grid h-[326px] grid-cols-4 gap-[30px] bg-[#0e0e0f] px-3">
                    <BracketConnectors containerRef={panelRef} edges={EDGES} color="#e6101d" strokeWidth={1.5} />
                    <div className="relative">
                        {round('quarterfinals').map((match, i) => (
                            <PlayoffMatch
                                key={match.id}
                                node={`qf-${i}`}
                                match={match}
                                top={TOPS.quarterfinals[i]}
                                onOpen={onOpen}
                                placeholders={[
                                    t('seed', { seed: QUARTERFINAL_SEEDS[i][0] }),
                                    t('seed', { seed: QUARTERFINAL_SEEDS[i][1] }),
                                ]}
                            />
                        ))}
                    </div>
                    <div className="relative">
                        {round('semifinals').map((match, i) => (
                            <PlayoffMatch
                                key={match.id}
                                node={`sf-${i}`}
                                match={match}
                                top={TOPS.semifinals[i]}
                                onOpen={onOpen}
                                placeholders={[
                                    t('winnerOf', { match: `QF${i * 2 + 1}` }),
                                    t('winnerOf', { match: `QF${i * 2 + 2}` }),
                                ]}
                            />
                        ))}
                    </div>
                    <div className="relative">
                        {finalMatch ? (
                            <PlayoffMatch
                                node="final-0"
                                match={finalMatch}
                                top={TOPS.final[0]}
                                onOpen={onOpen}
                                placeholders={[t('winnerOf', { match: 'SF1' }), t('winnerOf', { match: 'SF2' })]}
                            />
                        ) : null}
                        <div className="border-cs2-red text-cs2-red absolute inset-x-0 top-[210px] flex h-[22px] items-center justify-between border px-2 font-mono text-[11px] tracking-[0.05em] uppercase">
                            <span>{t('thirdPlace')}</span>
                            <span>{t('bestOf', { count: 3 })}</span>
                        </div>
                        {round('thirdPlace').map((match) => (
                            <PlayoffMatch
                                key={match.id}
                                node="third-0"
                                match={match}
                                top={TOPS.thirdPlace[0]}
                                onOpen={onOpen}
                                placeholders={[t('loserOf', { match: 'SF1' }), t('loserOf', { match: 'SF2' })]}
                            />
                        ))}
                    </div>
                    <div className="relative">
                        <div data-node="champion" className="absolute inset-x-0 top-[139px] flex h-[35px] gap-px">
                            <ShieldTile team={champion ?? null} className="w-[35px]" />
                            <span className="font-display flex min-w-0 flex-1 items-center truncate bg-[#dcdbd7] px-2 text-base font-bold text-[#111] uppercase">
                                {champion?.name ?? t('champions')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
});
