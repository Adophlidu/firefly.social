import { EqualIcon } from '@dimensiondev/icons/EqualIcon';
import { cn } from '@dimensiondev/utils/cn';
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
                    className="mb-2 flex flex-col gap-2"
                    values={selectedChoices}
                    onReorder={(newOrder) => {
                        onChange?.(newOrder.map((x) => choices.indexOf(x) + 1));
                    }}
                >
                    {selectedChoices.map((choice, index) => {
                        return (
                            <Reorder.Item key={choice} value={choice}>
                                <div
                                    className={cn(
                                        'border-lightHighlight bg-lightHighlight/10 text-lightHighlight flex min-h-9 w-full items-center justify-between rounded-lg border px-3 py-1.5',
                                        {
                                            'opacity-40': disabled,
                                        },
                                    )}
                                >
                                    <span className="flex-1 truncate pr-2 text-sm font-bold leading-[18px]">
                                        #{index + 1} {choice}
                                    </span>
                                    <EqualIcon width={16} height={16} className="shrink-0" />
                                </div>
                            </Reorder.Item>
                        );
                    })}
                </Reorder.Group>
            ) : null}
            <div className="flex flex-col gap-2">
                {choices
                    .filter((x) => !selectedChoices.includes(x))
                    .map((choice) => (
                        <div
                            key={choice}
                            className={cn(
                                'text-main border-line flex min-h-9 w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-1.5 transition-colors',
                                {
                                    'hover:border-lightHighlight hover:text-lightHighlight': !disabled,
                                    'opacity-40': disabled,
                                },
                            )}
                            onClick={() => {
                                onChange?.([...selectedChoices, choice].map((x) => choices.indexOf(x) + 1));
                            }}
                        >
                            <span className="flex-1 truncate text-sm font-bold leading-[18px]">{choice}</span>
                        </div>
                    ))}
            </div>
        </div>
    );
});
