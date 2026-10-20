import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

export interface SnapshotChoiceProps {
    selected?: boolean;
    value: string;
    onClick: (value: string) => void;
    disabled?: boolean;
}

export const SnapshotChoice = memo<SnapshotChoiceProps>(function SnapshotChoice({
    selected = false,
    disabled = false,
    value,
    onClick,
}) {
    return (
        <ClickableArea
            className={cn(
                'flex min-h-9 w-full cursor-pointer items-center justify-between rounded-lg border px-3 py-1.5 transition-colors',
                {
                    'hover:border-lightHighlight hover:text-lightHighlight': !disabled,
                    'border-line text-main': !selected,
                    'border-lightHighlight bg-lightHighlight/10 text-lightHighlight': selected,
                    'cursor-default opacity-40': disabled,
                },
            )}
            onClick={() => {
                if (disabled) return;
                onClick(value);
            }}
        >
            <span className="flex-1 truncate text-left text-sm font-bold leading-[18px]">{value}</span>
            {selected ? <CheckCircleIcon variant="filled" width={18} height={18} className="ml-2 shrink-0" /> : null}
        </ClickableArea>
    );
});
