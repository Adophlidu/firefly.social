import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { classNames } from '@dimensiondev/utils/classNames';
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
            className={classNames(
                'bg-primaryBottom flex w-full cursor-pointer items-center justify-between rounded-[10px] border px-5 py-2.5',
                {
                    'hover:border-lightHighlight hover:text-lightHighlight': !disabled,
                    'text-main border-transparent': !selected,
                    'border-lightHighlight text-lightHighlight border !py-[7px]': selected,
                    'cursor-default opacity-40': disabled,
                },
            )}
            onClick={() => {
                if (disabled) return;
                onClick(value);
            }}
        >
            <span className="flex-1 truncate text-left text-sm font-bold leading-[18px]">{value}</span>
            {selected ? <CheckCircleIcon variant="filled" width={24} height={24} className="ml-2 shrink-0" /> : null}
        </ClickableArea>
    );
});
