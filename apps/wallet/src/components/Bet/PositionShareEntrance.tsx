import { SendIcon } from '@dimensiondev/icons/SendIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import type { HTMLProps } from 'react';

// Not a <button>: it sits inside the card's own <button>, and HTML forbids
// nested buttons (React flags it as a hydration error).
interface PositionShareEntranceProps extends HTMLProps<HTMLDivElement> {
    onClick?: () => void;
}

export function PositionShareEntrance({ className, onClick, ...rest }: PositionShareEntranceProps) {
    return (
        <div
            role="button"
            tabIndex={0}
            className={classNames(
                'flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-link/[0.2]',
                className,
            )}
            {...rest}
            onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onClick?.();
            }}
            onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                event.stopPropagation();
                onClick?.();
            }}
        >
            <SendIcon variant="filled" width={16} height={16} className="text-[#8E96FF]" />
        </div>
    );
}
