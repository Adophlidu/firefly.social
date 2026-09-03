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
 * One row in a Snapshot proposal's voter list: voter · choice · voting power.
 * apps/web wires the voter link and formats the numbers in
 * `components/Snapshot/SnapshotVotesList.tsx`.
 */
export const SnapshotVoteRow = memo<SnapshotVoteRowProps>(function SnapshotVoteRow({
    voter,
    choiceLabel,
    vpLabel,
    symbol,
}) {
    return (
        <div className="mb-2 flex items-center gap-[14px] text-sm leading-[16px]">
            {voter}
            <div className="flex-1">
                <TextOverflowTooltip className="max-sm:block" placement="top-start" content={choiceLabel}>
                    <span className="text-main truncate">{choiceLabel}</span>
                </TextOverflowTooltip>
            </div>

            <div className="flex gap-1">
                <span className="text-main">{vpLabel}</span>
                <span className="text-main">{symbol}</span>
            </div>
        </div>
    );
});
