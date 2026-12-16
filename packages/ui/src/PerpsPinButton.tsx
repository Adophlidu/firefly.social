import { PinIcon } from '@dimensiondev/icons/PinIcon';
import { StarIcon } from '@dimensiondev/icons/StarIcon';
import { UnpinIcon } from '@dimensiondev/icons/UnpinIcon';
import { cn } from '@dimensiondev/utils/cn';
import { type ButtonHTMLAttributes, memo } from 'react';

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children' | 'type'> {
    pinned: boolean;
    label: string;
    variant?: 'pin' | 'star';
}

export const PerpsPinButton = memo(function PerpsPinButton({
    pinned,
    label,
    variant = 'pin',
    className,
    ...rest
}: Props) {
    return (
        <button
            type="button"
            aria-label={label}
            aria-pressed={pinned}
            className={cn(
                // On touch screens the invisible ::after widens the target; the glyph keeps its size.
                "focus-visible:ring-highlight group/pin relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-3 [@media(pointer:coarse)]:after:content-['']",
                'flex shrink-0 items-center justify-center outline-none focus-visible:rounded focus-visible:ring-2 disabled:cursor-wait disabled:opacity-60',
                pinned ? (variant === 'star' ? 'text-warn' : 'text-main') : 'text-third hover:text-main',
                className,
            )}
            {...rest}
        >
            {variant === 'star' ? (
                <StarIcon variant={pinned ? 'filled' : 'outline'} className="size-full" />
            ) : pinned ? (
                <>
                    {/* Pinned shows a filled pin; hover or focus previews the unpin action. */}
                    <PinIcon
                        variant="filled"
                        className="size-full group-hover/pin:hidden group-focus-visible/pin:hidden"
                    />
                    <UnpinIcon className="hidden size-full group-hover/pin:block group-focus-visible/pin:block" />
                </>
            ) : (
                <PinIcon className="size-full" />
            )}
        </button>
    );
});
