import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Switch as HeadlessSwitch, type SwitchProps as HeadlessSwitchProps } from '@headlessui/react';
import { memo } from 'react';

import { cva } from '#/cva.js';
import { touchTargetClassName } from '#/touchTargetClassName.js';

export interface SwitchProps extends Omit<HeadlessSwitchProps, 'className'> {
    loading?: boolean;
    className?: string;
    size?: 'sm' | 'md' | 'lg';
    /**
     * `'default'` keeps the built-in palette; `'none'` emits no background class at all,
     * leaving the whole track colour to `className`.
     *
     * A caller's `bg-*` only replaces the base `bg-second`; the built-in
     * `data-[checked]:` and `dark:` backgrounds would still apply. Defaults to `'default'`.
     */
    tone?: 'default' | 'none';
    /** Appended to the thumb's class list. Defaults to undefined, which renders as before. */
    thumbClassName?: string;
}

// Every track is shorter than a fingertip, so the hit area is always at least 44×44 on mobile.
const switchClassName = cva(
    `group inline-flex shrink-0 items-center rounded-full transition ${touchTargetClassName(true)}`,
    {
        variants: {
            tone: {
                default: 'bg-second data-[checked]:bg-highlight dark:bg-bg data-[checked]:dark:bg-highlight',
                none: '',
            },
            size: {
                sm: 'h-[18px] w-[32px]',
                md: 'h-[22px] w-11',
                lg: 'h-[31px] w-[51px]',
            },
        },
        defaultVariants: {
            tone: 'default',
            size: 'md',
        },
    },
);

const switchThumbClassName = cva('flex items-center justify-center rounded-full bg-white transition', {
    variants: {
        size: {
            sm: 'size-[14px] translate-x-[2px] group-data-[checked]:translate-x-[16px]',
            md: 'size-4 translate-x-1 group-data-[checked]:translate-x-6',
            lg: 'size-[27px] translate-x-[2px] group-data-[checked]:translate-x-[22px]',
        },
    },
    defaultVariants: {
        size: 'md',
    },
});

export const Switch = memo<SwitchProps>(function Switch({
    className,
    loading,
    size = 'md',
    tone = 'default',
    thumbClassName,
    ...rest
}) {
    return (
        <HeadlessSwitch {...rest} className={switchClassName({ tone, size, className })}>
            <span className={switchThumbClassName({ size, className: thumbClassName })}>
                {loading ? <LoadingIcon className="text-darkBottom" size={12} /> : null}
            </span>
        </HeadlessSwitch>
    );
});
