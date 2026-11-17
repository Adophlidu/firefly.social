'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useTranslations } from 'next-intl';
import { memo } from 'react';

import { SwissMatchRow } from '#/components/Cs2/Bracket/SwissMatchRow.js';
import { TeamLogo } from '#/components/Cs2/Bracket/TeamLogo.js';
import { useOpenMatch } from '#/components/Cs2/Bracket/useOpenMatch.js';
import type { SwissOutcome, SwissPool, SwissStage } from '#/services/bracket/types.js';

function PoolBlock({ pool, onOpen }: { pool: SwissPool; onOpen: (slug: string) => void }) {
    const t = useTranslations('cs2.bracket');
    return (
        <div className="w-full border border-[#2b2f36] bg-black/80">
            <div className="font-display flex items-center justify-between bg-[#d9d9d6] px-2 py-0.5 text-[11px] font-bold text-black">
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
        <div className={cn('w-full border', qualified ? 'border-cs2-red' : 'border-[#475569]')}>
            <div
                className={cn(
                    'font-display px-2 py-1 text-center text-[11px] font-bold text-white uppercase',
                    qualified ? 'bg-cs2-red' : 'bg-black',
                )}
            >
                {qualified ? t('qualified', { record: outcome.record }) : t('eliminated', { record: outcome.record })}
            </div>
            <div className="flex items-center justify-center gap-2 bg-black/80 px-2 py-2">
                {Array.from({ length: outcome.size }, (_, i) => {
                    const team = outcome.teams[i];
                    return (
                        <TeamLogo
                            key={team?.id ?? `slot-${i}`}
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

    return (
        <div className="cs2-scroll-x overflow-x-auto">
            <div className="grid min-w-[1080px] grid-cols-6 gap-4">
                {stage.columns.map((column, index) => (
                    <div key={index} className="flex flex-col">
                        <h3 className="font-display text-cs2-text mb-4 border-b border-[rgba(30,41,59,0.8)] pb-3 text-center text-base font-medium tracking-[0.1em] uppercase">
                            {index < stage.columns.length - 1 ? t('round', { round: index + 1 }) : t('final')}
                        </h3>
                        <div className="flex flex-1 flex-col justify-center gap-4">
                            {column.blocks.map((block) =>
                                block.kind === 'pool' ? (
                                    <PoolBlock key={block.record} pool={block} onOpen={onOpen} />
                                ) : (
                                    <OutcomeBlock key={block.record} outcome={block} />
                                ),
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
});
