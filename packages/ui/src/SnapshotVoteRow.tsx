import { memo, type ReactNode } from 'react';

import { TextOverflowTooltip } from '#/TextOverflowTooltip.js';

export interface SnapshotVoteRowProps {
    /** Linked avatar + voter name. The app wires its own Link / Avatar / ENS. */
    voter: ReactNode;
    /** The chosen option(s), already formatted by the app. */
    choiceLabel: string;
    /** Voting power, already formatted (e.g. `nFormatter(vp)`). */
    vpLabel: string;
    symbol: string;
}

/**
 * One compact row in a Snapshot proposal's voter list: voter · choice · voting
 * power on a single line; a long choice is truncated with the full text in a
 * tooltip. apps/web wires the voter link and formats the numbers in
 * `components/Snapshot/SnapshotVotesList.tsx`.
 */
export const SnapshotVoteRow = memo<SnapshotVoteRowProps>(function SnapshotVoteRow({
    voter,
    choiceLabel,
    vpLabel,
    symbol,
}) {
    return (
        <div className="flex items-center gap-2 py-1 text-sm leading-[18px]">
            <div className="w-[120px] shrink-0 max-md:w-1/4">{voter}</div>
            <TextOverflowTooltip className="max-sm:block" placement="top-start" content={choiceLabel} maxWidth={320}>
                <span className="text-secondary min-w-0 flex-1 truncate">{choiceLabel}</span>
            </TextOverflowTooltip>
            <span className="text-main shrink-0 whitespace-nowrap font-medium tabular-nums">
                {vpLabel} {symbol}
            </span>
        </div>
    );
});
