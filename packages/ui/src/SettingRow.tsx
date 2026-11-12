import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

export interface SettingRowProps {
    title: ReactNode;
    /** Wraps onto as many lines as it needs; never truncated next to the control. */
    description?: ReactNode;
    /** A Switch, checkbox or button; it keeps its size and stays vertically centred. */
    control: ReactNode;
    className?: string;
}

/** One settings line: title and description on the left, the control on the right. */
export const SettingRow = memo(function SettingRow({ title, description, control, className }: SettingRowProps) {
    return (
        <div className={cn('flex items-center gap-3', className)}>
            <div className="min-w-0 flex-1">
                <p className="text-main break-words text-base font-bold">{title}</p>
                {description ? <p className="text-second text-medium mt-1 break-words">{description}</p> : null}
            </div>
            <div className="flex shrink-0 items-center">{control}</div>
        </div>
    );
});
