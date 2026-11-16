import { cn } from '@dimensiondev/utils/cn';
import { isValidElement, type HTMLAttributes, type ReactNode, type Ref } from 'react';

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

/** Flatten a ReactNode into plain text for the native title tooltip on truncated lines. */
function getReactNodeText(node: ReactNode): string {
    if (node == null || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(getReactNodeText).join('');
    if (isValidElement<{ children?: ReactNode }>(node)) return getReactNodeText(node.props.children);
    return '';
}

/**
 * One row of a MenuGroup list: icon, title with an optional secondary line, and a trailing action.
 * Render it as the child of a headless `MenuItem` so it receives the item's ref, role and focus state.
 */
export function MenuListItem({ ref, icon, title, description, trailing, className, ...rest }: MenuListItemProps) {
    const descriptionText = description == null ? '' : getReactNodeText(description);

    return (
        <div
            ref={ref}
            {...rest}
            className={cn(
                'hover:bg-bg data-[focus]:bg-bg flex min-h-8 cursor-pointer items-center gap-2 px-3 py-1',
                className,
            )}
        >
            {icon}
            <div className="min-w-[100px] grow">
                <div className="text-main text-[13px] font-bold leading-[18px]">{title}</div>
                {description ? (
                    <div
                        className="text-second max-w-[160px] truncate text-xs leading-4"
                        title={descriptionText || undefined}
                    >
                        {description}
                    </div>
                ) : null}
            </div>
            {trailing}
        </div>
    );
}
