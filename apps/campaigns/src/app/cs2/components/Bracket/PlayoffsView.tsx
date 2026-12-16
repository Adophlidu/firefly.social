'use client';

import { polymarketEventPath } from '@dimensiondev/campaign/polymarket/paths';
import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo, useRef } from 'react';

import { BracketConnectors, type ConnectorEdge } from '#/app/cs2/components/Bracket/BracketConnectors.js';
import { TbdLogo, TeamLogo } from '#/app/cs2/components/Bracket/TeamLogo.js';
import { useOpenMatch } from '#/app/cs2/components/Bracket/useOpenMatch.js';
import { useScrollColumnIntoView } from '#/app/cs2/components/Bracket/useScrollColumnIntoView.js';
import { FireflyLink } from '#/app/cs2/components/FireflyLink.js';
import { resolvePlayoffFocusColumn } from '#/app/cs2/services/bracket/focus.js';
import type { BracketMatch, BracketTeam, PlayoffRound } from '#/app/cs2/services/bracket/types.js';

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
                <TeamLogo teamId={team.id} logo={team.logo} name={team.name} size={20} tone="white" />
            ) : (
                <TbdLogo size={18} className="text-white" />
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
                    'font-display flex flex-1 items-center px-1.5 text-sm font-bold whitespace-nowrap text-[#2a2a2a] uppercase',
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
        <FireflyLink
            data-node={node}
            path={match.slug ? polymarketEventPath(match.slug) : null}
            onOpen={() => match.slug && onOpen(match.slug)}
            style={{ top }}
            className={cn(
                'absolute inset-x-0 flex flex-col gap-[3px] text-left',
                match.slug ? 'hover:opacity-90' : null,
            )}
        >
            <TeamRow team={match.teams[0]} placeholder={placeholders[0]} match={match} />
            <TeamRow team={match.teams[1]} placeholder={placeholders[1]} match={match} />
        </FireflyLink>
    );
}

/** Quarterfinals → Semifinals → Grand Final → Champions, plus the 3rd place decider. */
export const PlayoffsView = memo(function PlayoffsView({ rounds }: { rounds: PlayoffRound[] }) {
    const t = useTranslations('cs2.bracket');
    const onOpen = useOpenMatch();
    const focus = resolvePlayoffFocusColumn(rounds);
    const scrollerRef = useScrollColumnIntoView(focus);
    const panelRef = useRef<HTMLDivElement>(null);

    const round = (key: PlayoffRound['key']) => rounds.find((item) => item.key === key)?.matches ?? [];
    const finalMatch = round('final')[0];
    const champion = finalMatch?.status === 'finished' ? finalMatch.teams.find((team) => team.winner) : undefined;

    const headers = [t('quarterfinals'), t('semifinals'), t('grandFinal'), t('champions')];

    return (
        <div ref={scrollerRef} className="cs2-scroll-x snap-x snap-mandatory scroll-pl-3 overflow-x-auto">
            <div className="min-w-[1080px]">
                <div className="mb-8 border-b border-[rgba(30,41,59,0.8)] pb-3">
                    <div className="grid grid-cols-4 gap-[30px] px-3">
                        {headers.map((header, index) => (
                            <h3
                                key={header}
                                className={cn(
                                    'font-display text-center text-base font-medium tracking-[0.1em] uppercase',
                                    index === focus ? 'text-cs2-red' : 'text-cs2-text',
                                )}
                            >
                                {header}
                            </h3>
                        ))}
                    </div>
                </div>
                <div ref={panelRef} className="relative grid h-[326px] grid-cols-4 gap-[30px] bg-[#0e0e0f] px-3">
                    <BracketConnectors containerRef={panelRef} edges={EDGES} color="#e6101d" strokeWidth={1.5} />
                    <div data-focus-column={0} className="relative snap-start snap-always">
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
                    <div data-focus-column={1} className="relative snap-start snap-always">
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
                    <div data-focus-column={2} className="relative snap-start snap-always">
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
                    <div data-focus-column={3} className="relative snap-start snap-always">
                        <div data-node="champion" className="absolute inset-x-0 top-[139px] flex h-[35px] gap-px">
                            <ShieldTile team={champion ?? null} className="w-[35px]" />
                            <span className="font-display flex flex-1 items-center bg-[#dcdbd7] px-2 text-base font-bold whitespace-nowrap text-[#111] uppercase">
                                {champion?.name ?? t('champions')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
});
