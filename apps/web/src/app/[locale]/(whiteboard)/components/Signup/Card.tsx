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

// The outline of card-bg.svg (544x680, stretched like the svg), so an overlay keeps the
// stepped pixel corners instead of painting over them.
const CARD_OUTLINE = [
    [16, 0],
    [528, 0],
    [528, 8],
    [536, 8],
    [536, 16],
    [544, 16],
    [544, 664],
    [536, 664],
    [536, 672],
    [528, 672],
    [528, 680],
    [16, 680],
    [16, 672],
    [8, 672],
    [8, 664],
    [0, 664],
    [0, 16],
    [8, 16],
    [8, 8],
    [16, 8],
];
const CARD_CLIP_PATH = `polygon(${CARD_OUTLINE.map(([x, y]) => `${(x / 544) * 100}% ${(y / 680) * 100}%`).join(', ')})`;

export function CardOverlay({ className, children }: React.HTMLProps<HTMLDivElement>) {
    return (
        <div className={classNames('absolute inset-0 z-10', className)} style={{ clipPath: CARD_CLIP_PATH }}>
            {children}
        </div>
    );
}
