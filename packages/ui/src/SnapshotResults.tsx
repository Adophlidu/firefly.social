'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { cn } from '@dimensiondev/utils/cn';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Plural, Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useState } from 'react';

import { TextOverflowTooltip } from '#/TextOverflowTooltip.js';

export interface SnapshotResultsProps {
    choices: string[];
    scores: number[];
    symbol: string;
    scoreTotal: number;
    votes: number;
    /**
     * The voter list. Injected so this package stays free of the app's
     * data-fetching / virtualized list; see apps/web `Snapshot/SnapshotResults.tsx`.
     */
    votesList?: ReactNode;
}

function formatScore(score: number) {
    return score > 1 ? nFormatter(score) : score.toFixed(2);
}

/** @param value 0-1 */
function formatPercent(value: number) {
    if (value < 0.0001) return '< 0.01%';
    const percentage = (value * 100)
        .toFixed(2)
        .replace(/(\.\d*?)0+$/, '$1')
        .replace(/\.$/, '');
    return `${percentage}%`;
}

function formatBarWidth(value: number) {
    return value
        .toFixed(2)
        .replace(/(\.\d*?)0+$/, '$1')
        .replace(/\.$/, '');
}

/**
 * Presentational results panel for a Snapshot proposal — per-choice score bars
 * with the leading choice emphasised, a totals line, and a collapsible slot for
 * the voter list. apps/web wraps it with the real proposal data and the
 * virtualized `SnapshotVotesList` in `Snapshot/SnapshotResults.tsx`.
 */
export const SnapshotResults = memo<SnapshotResultsProps>(function SnapshotResults({
    choices,
    scores,
    symbol,
    scoreTotal,
    votes,
    votesList,
}) {
    const [showVotes, setShowVotes] = useState(false);
    const topScore = Math.max(0, ...scores);

    return (
        <div className="flex flex-col gap-2.5">
            {choices.map((choice, index) => {
                const score = scores[index] || 0;
                const leading = score > 0 && score === topScore;
                return (
                    <div key={index} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-3 text-sm leading-[18px]">
                            <TextOverflowTooltip className="max-sm:block" placement="top" content={choice}>
                                <span className={cn('truncate', leading ? 'text-main font-bold' : 'text-secondary')}>
                                    {choice}
                                </span>
                            </TextOverflowTooltip>
                            <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap tabular-nums">
                                <span className="text-secondary text-xs">
                                    {formatScore(score)} {symbol}
                                </span>
                                <span className={cn(leading ? 'text-main font-bold' : 'text-secondary')}>
                                    {scoreTotal ? formatPercent(score / scoreTotal) : '0%'}
                                </span>
                            </span>
                        </div>
                        <div className="bg-line h-1 w-full overflow-hidden rounded-full">
                            <div
                                className={cn(
                                    'h-full rounded-full',
                                    leading ? 'bg-lightHighlight' : 'bg-lightHighlight/40',
                                )}
                                style={{
                                    width: `${scoreTotal ? formatBarWidth((score / scoreTotal) * 100) : 0}%`,
                                }}
                            />
                        </div>
                    </div>
                );
            })}

            <div className="text-secondary flex items-center justify-between gap-2 text-xs leading-4">
                <span className="truncate">
                    {formatScore(scoreTotal)} {symbol} · <Plural value={votes} one="# vote" other="# votes" />
                </span>
                {votesList && votes ? (
                    <button
                        type="button"
                        className="text-lightHighlight flex shrink-0 items-center gap-0.5 font-bold hover:opacity-80"
                        onClick={() => setShowVotes((value) => !value)}
                    >
                        {showVotes ? <Trans>Hide votes</Trans> : <Trans>View votes</Trans>}
                        <ChevronDownIcon
                            width={12}
                            height={12}
                            className={cn('transition-transform', { 'rotate-180': showVotes })}
                        />
                    </button>
                ) : null}
            </div>

            {showVotes && votesList ? (
                <div className="bg-primaryBottom flex h-[240px] flex-col rounded-xl px-3 pt-3">{votesList}</div>
            ) : null}
        </div>
    );
});
