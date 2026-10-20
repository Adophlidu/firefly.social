import { SnapshotChoice } from '@dimensiondev/ui/SnapshotChoice';
import { memo } from 'react';

export interface SnapshotSingleChoicesProps {
    choices: string[];
    value?: number;
    disabled?: boolean;
    onChange?: (index?: number) => void;
}

export const SnapshotSingleChoices = memo<SnapshotSingleChoicesProps>(function SnapshotSingleChoices({
    choices,
    disabled = false,
    onChange,
    value,
}) {
    return (
        <div className="flex flex-col gap-2">
            {choices.map((choice, index) => {
                const optionIndex = index + 1;
                return (
                    <SnapshotChoice
                        key={choice}
                        value={choice}
                        selected={value === index + 1}
                        onClick={() => {
                            onChange?.(!(value && value === optionIndex) ? optionIndex : undefined);
                        }}
                        disabled={disabled}
                    />
                );
            })}
        </div>
    );
});
