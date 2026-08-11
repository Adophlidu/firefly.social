import { classNames } from '@dimensiondev/utils/classNames';
import { type HTMLProps, memo, type ReactNode } from 'react';

export interface AsideTitleProps extends HTMLProps<HTMLHeadingElement> {
    caption: ReactNode;
    more?: ReactNode;
}

export const AsideTitle = memo(function AsideTitle({ className, ...props }: AsideTitleProps) {
    return (
        <div className={classNames('flex items-center justify-between px-3 pb-4', className)}>
            <h2 className="text-xl leading-none font-bold">{props.caption}</h2>
            {props.more}
        </div>
    );
});
