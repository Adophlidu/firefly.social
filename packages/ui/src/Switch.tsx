import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { Switch as HeadlessSwitch, type SwitchProps as HeadlessSwitchProps } from '@headlessui/react';
import { memo } from 'react';

export interface SwitchProps extends Omit<HeadlessSwitchProps, 'className'> {
    loading?: boolean;
    className?: string;
    size?: 'small' | 'medium';
}

export const Switch = memo<SwitchProps>(function Switch({ className, loading, size = 'medium', ...rest }) {
    return (
        <HeadlessSwitch
            {...rest}
            className={classNames(
                'group bg-second data-[checked]:bg-highlight dark:bg-bg data-[checked]:dark:bg-highlight inline-flex shrink-0 items-center rounded-full transition',
                className,
                {
                    'h-[18px] w-[32px]': size === 'small',
                    'h-[22px] w-11': size === 'medium',
                },
            )}
        >
            <span
                className={classNames('flex items-center justify-center rounded-full bg-white transition', {
                    'size-[14px] translate-x-[2px] group-data-[checked]:translate-x-[16px]': size === 'small',
                    'size-4 translate-x-1 group-data-[checked]:translate-x-6': size === 'medium',
                })}
            >
                {loading ? <LoadingIcon className="text-darkBottom" size={12} /> : null}
            </span>
        </HeadlessSwitch>
    );
});
