import CardBg from '@dimensiondev/assets/card-bg.svg';
import { classNames } from '@dimensiondev/utils/classNames';

interface CardProps extends React.HTMLProps<HTMLDivElement> {}

export function Card({ className, children }: CardProps) {
    return (
        <div
            className={classNames(
                // phones: a real height (the 544/680 ratio would clip the content at 90vw)
                'relative h-[78dvh] max-h-[90%] w-[90vw] md:aspect-[544/680] md:h-[680px] md:w-[544px]',
                className,
            )}
        >
            <CardBg preserveAspectRatio="none" width={'100%'} height={'100%'} className="absolute inset-0" />
            <div className="absolute inset-0 z-1">{children}</div>
        </div>
    );
}
