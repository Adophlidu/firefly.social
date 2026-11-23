'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo, useRef } from 'react';

import { BracketConnectors, type ConnectorEdge } from '#/components/Cs2/Bracket/BracketConnectors.js';
import { SwissMatchRow } from '#/components/Cs2/Bracket/SwissMatchRow.js';
import { TeamLogo } from '#/components/Cs2/Bracket/TeamLogo.js';
import { useOpenMatch } from '#/components/Cs2/Bracket/useOpenMatch.js';
import type { SwissOutcome, SwissPool, SwissStage } from '#/services/bracket/types.js';

/** Each open record feeds the record its winners and its losers move to. */
const SWISS_EDGES: ConnectorEdge[] = [
    { from: '0-0', to: ['1-0', '0-1'] },
    { from: '1-0', to: ['2-0', '1-1'] },
    { from: '0-1', to: ['1-1', '0-2'] },
    { from: '2-0', to: ['3-0', '2-1'] },
    { from: '1-1', to: ['2-1', '1-2'] },
    { from: '0-2', to: ['1-2', '0-3'] },
    { from: '2-1', to: ['3-1', '2-2'] },
    { from: '1-2', to: ['2-2', '1-3'] },
    { from: '2-2', to: ['3-2', '2-3'] },
];

function PoolBlock({ pool, onOpen }: { pool: SwissPool; onOpen: (slug: string) => void }) {
    const t = useTranslations('cs2.bracket');
    return (
        <div data-node={pool.record} className="w-full border border-[#2b2f36] bg-black">
            <div className="font-display flex h-[18px] items-center justify-between bg-[#d9d9d6] px-2 text-[11px] font-bold text-black">
                <span>{t('bestOf', { count: pool.bestOf })}</span>
                <span>{pool.record}</span>
            </div>
            {pool.matches.map((match) => (
                <SwissMatchRow key={match.id} match={match} onOpen={onOpen} />
            ))}
        </div>
    );
}

function OutcomeBlock({ outcome }: { outcome: SwissOutcome }) {
    const t = useTranslations('cs2.bracket');
    const qualified = outcome.kind === 'qualified';
    return (
        <div
            data-node={outcome.record}
            className={cn('w-full border', qualified ? 'border-cs2-red' : 'border-[#475569]')}
        >
            <div
                className={cn(
                    'font-display px-2 py-0.5 text-center text-xs font-bold tracking-[0.05em] text-white uppercase',
                    qualified ? 'bg-cs2-red' : 'bg-black',
                )}
            >
                {qualified ? t('qualified', { record: outcome.record }) : t('eliminated', { record: outcome.record })}
            </div>
            <div className="flex h-7 items-center justify-center gap-2 bg-black">
                {Array.from({ length: outcome.size }, (_, i) => {
                    const team = outcome.teams[i];
                    return (
                        <TeamLogo
                            key={team?.id ?? `slot-${i}`}
                            teamId={team?.id}
                            logo={team?.logo ?? null}
                            name={team?.name ?? t('tbd')}
                            size={22}
                            className={cn(!qualified && team ? 'opacity-50 grayscale' : null)}
                        />
                    );
                })}
            </div>
        </div>
    );
}

/** Six columns (Round 1–5, Final); scrolls sideways below the desktop width. */
export const SwissStageView = memo(function SwissStageView({ stage }: { stage: SwissStage }) {
    const t = useTranslations('cs2.bracket');
    const onOpen = useOpenMatch();

    const panelRef = useRef<HTMLDivElement>(null);

    return (
        <div className="cs2-scroll-x overflow-x-auto">
            {/* Columns grow to fit full team names; the panel scrolls sideways when they do not fit. */}
            <div className="w-max min-w-[max(1064px,100%)]">
                <div className="mb-8 grid grid-cols-[repeat(6,minmax(max-content,1fr))] gap-4 border-b border-[rgba(30,41,59,0.8)] pb-3">
                    {stage.columns.map((_, index) => (
                        <h3
                            key={index}
                            className="font-display text-cs2-text text-center text-base font-medium tracking-[0.1em] uppercase"
                        >
                            {index < stage.columns.length - 1 ? t('round', { round: index + 1 }) : t('final')}
                        </h3>
                    ))}
                </div>
                <div
                    ref={panelRef}
                    className="relative grid grid-cols-[repeat(6,minmax(max-content,1fr))] gap-4 bg-[#0e0e0f] px-3 py-2"
                >
                    <BracketConnectors containerRef={panelRef} edges={SWISS_EDGES} color="#4b5563" />
                    {stage.columns.map((column, index) => (
                        <div key={index} className="relative flex flex-col justify-center gap-4">
                            {column.blocks.map((block) =>
                                block.kind === 'pool' ? (
                                    <PoolBlock key={block.record} pool={block} onOpen={onOpen} />
                                ) : (
                                    <OutcomeBlock key={block.record} outcome={block} />
                                ),
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
});
