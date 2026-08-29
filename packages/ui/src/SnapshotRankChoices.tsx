import ReorderIcon from '@dimensiondev/assets/reorder.svg';
import { classNames } from '@dimensiondev/utils/classNames';
import { Reorder } from 'framer-motion';
import { memo } from 'react';

const EMPTY_LIST: never[] = [];

export interface SnapshotRankChoicesProps {
    choices: string[];
    disabled?: boolean;
    value?: number[];
    onChange?: (value: number[]) => void;
}

export const SnapshotRankChoices = memo<SnapshotRankChoicesProps>(function SnapshotRankChoice({
    choices,
    disabled = false,
    onChange,
    value = EMPTY_LIST,
}) {
    const selectedChoices = value.map((value) => {
        return choices[value - 1];
    });

    return (
        <div>
            {selectedChoices.length ? (
                <Reorder.Group
                    axis="y"
                    className="mb-3 flex flex-col gap-3"
                    values={selectedChoices}
                    onReorder={(newOrder) => {
                        onChange?.(newOrder.map((x) => choices.indexOf(x) + 1));
                    }}
                >
                    {selectedChoices.map((choice, index) => {
                        return (
                            <Reorder.Item key={choice} value={choice}>
                                <div
                                    className={classNames(
                                        'border-lightHighlight text-lightHighlight bg-primaryBottom flex w-full items-center justify-between rounded-[10px] border px-5 py-2',
                                        {
                                            'opacity-40': disabled,
                                        },
                                    )}
                                >
                                    <span className="flex-1 truncate pr-2 text-sm leading-[18px] font-bold">
                                        #{index + 1} {choice}
                                    </span>
                                    <ReorderIcon width={16} height={16} className="shrink-0" />
                                </div>
                            </Reorder.Item>
                        );
                    })}
                </Reorder.Group>
            ) : null}
            <div className="flex flex-col gap-3">
                {choices
                    .filter((x) => !selectedChoices.includes(x))
                    .map((choice) => (
                        <div
                            key={choice}
                            className={classNames(
                                'text-main bg-primaryBottom flex w-full items-center justify-between rounded-[10px] border border-transparent px-5 py-2',
                                {
                                    'hover:border-lightHighlight hover:text-lightHighlight': !disabled,
                                    'opacity-40': disabled,
                                },
                            )}
                            onClick={() => {
                                onChange?.([...selectedChoices, choice].map((x) => choices.indexOf(x) + 1));
                            }}
                        >
                            <span className="flex-1 truncate text-sm leading-[18px] font-bold">{choice}</span>
                        </div>
                    ))}
            </div>
        </div>
    );
});
