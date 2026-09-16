import { memo, type ReactNode } from 'react';

export interface TimelineTitleProps {
    title: ReactNode;
}

export const TimelineTitle = memo(function TimelineTitle(props: TimelineTitleProps) {
    return (
        <div className="flex h-[60px] w-full items-center px-4 pt-2.5 max-md:hidden">
            <h1 className="text-[20px] font-bold leading-6">{props.title}</h1>
        </div>
    );
});
