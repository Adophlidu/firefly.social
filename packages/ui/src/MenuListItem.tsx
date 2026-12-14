import { cn } from '@dimensiondev/utils/cn';
import { getReactNodeText } from '@dimensiondev/utils/getReactNodeText';
import type { HTMLAttributes, ReactNode, Ref } from 'react';

export interface MenuListItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    ref?: Ref<HTMLDivElement>;
    /** Leading visual, usually a 16px icon or image. */
    icon?: ReactNode;
    title: ReactNode;
    /** Secondary line under the title, truncated when too long. */
    description?: ReactNode;
    /** Trailing action, e.g. a CopyTextButton; stop its click from reaching the row. */
    trailing?: ReactNode;
}

/**
 * One row of a MenuGroup list: icon, title with an optional secondary line, and a trailing action.
 * Render it as the child of a headless `MenuItem` so it receives the item's ref, role and focus state.
 */
export function MenuListItem({ ref, icon, title, description, trailing, className, ...rest }: MenuListItemProps) {
    const descriptionText = description === null || description === undefined ? '' : getReactNodeText(description);

    return (
        <div
            ref={ref}
            {...rest}
            className={cn(
                // min-h-11 matches MenuButton so list and action rows share a 44px touch target.
                // min-w-0 + truncate on the title keep long labels from collapsing the icon in a sheet.
                'hover:bg-bg data-[focus]:bg-bg group-[:focus-visible:not([data-pointer])]/menu:data-[focus]:ring-highlight flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-2 px-3 py-2 group-[:focus-visible:not([data-pointer])]/menu:data-[focus]:ring-2 group-[:focus-visible:not([data-pointer])]/menu:data-[focus]:ring-inset',
                className,
            )}
        >
            {icon ? <span className="shrink-0">{icon}</span> : null}
            <div className="min-w-0 grow">
                <div className="text-main truncate text-[13px] font-bold leading-[18px]">{title}</div>
                {description ? (
                    <div
                        className="text-second max-w-[160px] truncate text-xs leading-4"
                        title={descriptionText || undefined}
                    >
                        {description}
                    </div>
                ) : null}
            </div>
            {trailing ? <span className="shrink-0">{trailing}</span> : null}
        </div>
    );
}
