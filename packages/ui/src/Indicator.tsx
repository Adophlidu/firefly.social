import { cn } from '@dimensiondev/utils/cn';
import { type HTMLProps, memo } from 'react';

export interface IndicatorProps extends HTMLProps<HTMLDivElement> {
    active?: boolean;
}

export const Indicator = memo<IndicatorProps>(function Indicator({ className, active, ...rest }) {
    return (
        <div {...rest} className={cn('w-[60px] min-w-2 cursor-pointer py-2', className)}>
            <div className={cn('bg-highlight h-1', active ? '' : 'opacity-50')} />
        </div>
    );
});
