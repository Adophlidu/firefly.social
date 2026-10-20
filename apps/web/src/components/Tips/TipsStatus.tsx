import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

interface TipsStatusProps {
    icon: ReactNode;
    tone: 'pending' | 'success' | 'danger';
    title: ReactNode;
    description?: ReactNode;
}

export const TipsStatus = memo<TipsStatusProps>(function TipsStatus({ icon, tone, title, description }) {
    return (
        <div className="flex flex-col items-center text-center">
            <div
                className={cn('flex size-16 items-center justify-center rounded-full', {
                    'bg-highlight/10 text-highlight': tone === 'pending',
                    'bg-success/10 text-success': tone === 'success',
                    'bg-danger/10 text-danger': tone === 'danger',
                })}
            >
                {icon}
            </div>
            <p className="mt-4 text-xl font-bold text-main">{title}</p>
            {description ? <div className="mt-1.5 w-full text-sm text-second">{description}</div> : null}
        </div>
    );
});
