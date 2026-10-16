import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { SubtractIcon } from '@dimensiondev/icons/SubtractIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import type React from 'react';

import { Button } from '#/components/Button.js';

export function BetAmountStepper({
    className,
    value,
    onChange,
    onDecrease,
    onIncrease,
    decreaseDisabled,
    increaseDisabled,
    inputClassName,
    inputProps,
    buttonClassName,
    decreaseButtonClassName,
    increaseButtonClassName,
}: {
    className?: string;
    value: string;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    onDecrease: () => void;
    onIncrease: () => void;
    decreaseDisabled?: boolean;
    increaseDisabled?: boolean;
    inputClassName?: string;
    inputProps?: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'className'>;
    buttonClassName?: string;
    decreaseButtonClassName?: string;
    increaseButtonClassName?: string;
}) {
    return (
        <div className={classNames('grid w-full grid-cols-[32px_1fr_32px] items-center gap-4 px-8', className)}>
            <Button
                variant="secondary"
                size="icon"
                className={classNames('size-8', buttonClassName, decreaseButtonClassName)}
                onClick={onDecrease}
                disabled={decreaseDisabled}
            >
                <SubtractIcon width={24} height={24} />
            </Button>
            <div className="flex w-full flex-col items-center">
                <input
                    type="text"
                    inputMode="decimal"
                    {...inputProps}
                    autoComplete="off"
                    value={value}
                    onChange={onChange}
                    className={classNames(
                        'ring-none w-full appearance-none border-none bg-transparent text-center text-[40px] font-bold tabular-nums leading-10 outline-none focus:ring-0',
                        inputClassName,
                    )}
                />
            </div>
            <Button
                variant="secondary"
                size="icon"
                className={classNames('size-8', buttonClassName, increaseButtonClassName)}
                onClick={onIncrease}
                disabled={increaseDisabled}
            >
                <AddIcon width={24} height={24} />
            </Button>
        </div>
    );
}
