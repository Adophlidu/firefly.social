import RadarIcon from '@dimensiondev/assets/radar.svg';
import { cn } from '@dimensiondev/utils/cn';
import type { HTMLProps } from 'react';

export function BaseNotFound(props: HTMLProps<HTMLDivElement>) {
    return (
        <main {...props} className={cn('flex flex-[1_1_100%] flex-col border-r border-line', props.className)}>
            <div className="flex grow flex-col items-center justify-center">
                <RadarIcon width={160} height={128} className="text-third" aria-hidden />
                {props.children}
            </div>
        </main>
    );
}
