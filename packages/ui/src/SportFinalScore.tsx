'use client';

import { classNames } from '@dimensiondev/utils';
import { memo, type ReactNode } from 'react';

interface SportScore {
    score?: number[];
}

// Mirrors apps/web's SportScoreType enum (Multiple = 2); homeTeam/awayTeam are accepted
// for call-site parity but are not rendered here.
const SPORT_SCORE_TYPE_MULTIPLE = 2;

export interface SportFinalScoreProps {
    homeTeam: unknown;
    awayTeam: unknown;
    scores: SportScore[];
    scoreType?: number;
    winResult?: number;
    /** Localized "FINAL" label, e.g. `<Trans>FINAL</Trans>`. */
    finalLabel: ReactNode;
}

function getSingleFinalScore(scores: SportScore[]): [number, number] {
    if (!scores.length || !scores[0].score?.length) return [0, 0];
    const s = scores[0].score;
    return [s[0] ?? 0, s[1] ?? 0];
}

function MultipleScores({ scores }: { scores: SportScore[] }) {
    return (
        <div className="flex flex-col items-center gap-0.5">
            {scores.map((set, i) => {
                if (!set.score?.length) return null;
                const home = set.score[0] ?? 0;
                const away = set.score[1] ?? 0;
                return (
                    <div key={i} className="flex items-center gap-2 text-xs">
                        <span className={classNames(home > away ? 'text-lightMain font-bold' : 'text-third')}>
                            {home}
                        </span>
                        <span className="text-third">-</span>
                        <span className={classNames(away > home ? 'text-lightMain font-bold' : 'text-third')}>
                            {away}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

export const SportFinalScore = memo(function SportFinalScore({
    scores,
    scoreType,
    winResult,
    finalLabel,
}: SportFinalScoreProps) {
    const isMultiple = scoreType === SPORT_SCORE_TYPE_MULTIPLE && scores.length > 1;

    if (isMultiple) {
        return (
            <div className="flex items-center gap-2">
                <span className="text-second rounded bg-[#f0f0f0] px-1.5 py-0.5 text-xs font-bold dark:bg-[#3a3a3a]">
                    {finalLabel}
                </span>
                <MultipleScores scores={scores} />
            </div>
        );
    }

    const [homeScore, awayScore] = getSingleFinalScore(scores);
    const homeWins = winResult === 0;
    const awayWins = winResult === 2;

    return (
        <div className="flex items-center gap-2">
            <span className="text-second rounded bg-[#f0f0f0] px-1.5 py-0.5 text-xs font-bold dark:bg-[#3a3a3a]">
                {finalLabel}
            </span>
            <div className="flex items-center gap-2">
                <span
                    className={classNames('text-sm font-bold', {
                        'text-lightMain': homeWins || winResult === undefined,
                        'opacity-40': !homeWins && winResult !== undefined,
                    })}
                >
                    {homeScore}
                </span>
                <span className="text-third text-sm">-</span>
                <span
                    className={classNames('text-sm font-bold', {
                        'text-lightMain': awayWins || winResult === undefined,
                        'opacity-40': !awayWins && winResult !== undefined,
                    })}
                >
                    {awayScore}
                </span>
            </div>
        </div>
    );
});
