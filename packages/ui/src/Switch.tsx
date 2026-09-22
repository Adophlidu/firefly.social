import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { Switch as HeadlessSwitch, type SwitchProps as HeadlessSwitchProps } from '@headlessui/react';
import { memo } from 'react';

export interface SwitchProps extends Omit<HeadlessSwitchProps, 'className'> {
    loading?: boolean;
    className?: string;
    size?: 'small' | 'medium' | 'large';
    /**
     * `'default'` keeps the built-in palette; `'none'` emits no background class at all,
     * leaving the whole track colour to `className`.
     *
     * A separate prop is needed because `classNames()` only concatenates: a caller's
     * `bg-*` and the built-in `bg-second` would both apply, and which one wins would
     * depend on Tailwind's output order rather than on the call site. Defaults to
     * `'default'`, which renders as before.
     */
    tone?: 'default' | 'none';
    /** Appended to the thumb's class list. Defaults to undefined, which renders as before. */
    thumbClassName?: string;
}

export const Switch = memo<SwitchProps>(function Switch({
    className,
    loading,
    size = 'medium',
    tone = 'default',
    thumbClassName,
    ...rest
}) {
    return (
        <HeadlessSwitch
            {...rest}
            className={classNames(
                'group inline-flex shrink-0 items-center rounded-full transition',
                tone === 'default'
                    ? 'bg-second data-[checked]:bg-highlight dark:bg-bg data-[checked]:dark:bg-highlight'
                    : undefined,
                {
                    'h-[18px] w-[32px]': size === 'small',
                    'h-[22px] w-11': size === 'medium',
                    'h-[31px] w-[51px]': size === 'large',
                },
                className,
            )}
        >
            <span
                className={classNames(
                    'flex items-center justify-center rounded-full bg-white transition',
                    {
                        'size-[14px] translate-x-[2px] group-data-[checked]:translate-x-[16px]': size === 'small',
                        'size-4 translate-x-1 group-data-[checked]:translate-x-6': size === 'medium',
                        'size-[27px] translate-x-[2px] group-data-[checked]:translate-x-[22px]': size === 'large',
                    },
                    thumbClassName,
                )}
            >
                {loading ? <LoadingIcon className="text-darkBottom" size={12} /> : null}
            </span>
        </HeadlessSwitch>
    );
});
