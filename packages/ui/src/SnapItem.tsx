import type { SnapItemProps } from '@dimensiondev/workers-snap';
import type { ReactNode } from 'react';

interface Props {
    props: SnapItemProps;
    onPress?: () => void;
    children?: ReactNode;
}

export function SnapItem({ props: { title, description, imageUrl }, onPress, children }: Props) {
    return (
        <div
            className="flex w-full items-center gap-3 p-2"
            onClick={onPress}
            role={onPress ? 'button' : undefined}
            tabIndex={onPress ? 0 : undefined}
        >
            {imageUrl ? (
                <div className="relative size-10 shrink-0 overflow-hidden rounded-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageUrl} alt={title} className="size-full object-cover" loading="lazy" />
                </div>
            ) : null}
            <div className="min-w-0 flex-1">
                <p className="text-main truncate text-sm font-medium">{title}</p>
                {description ? <p className="text-secondary truncate text-xs">{description}</p> : null}
            </div>
            {children ? (
                <div className="text-secondary flex shrink-0 items-center justify-end gap-1">{children}</div>
            ) : null}
        </div>
    );
}
