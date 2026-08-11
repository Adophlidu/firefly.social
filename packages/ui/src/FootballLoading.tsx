import FootballIcon from '@dimensiondev/assets/football.svg';
import { classNames } from '@dimensiondev/utils/classNames';
import { type HTMLProps, memo } from 'react';

export interface FootballLoadingProps extends HTMLProps<HTMLDivElement> {
    minHeight?: number | string;
    /** Diameter of the football in px. */
    size?: number;
}

export const FootballLoading = memo(function FootballLoading({
    className,
    minHeight = 500,
    size = 40,
}: FootballLoadingProps) {
    return (
        <div
            className={classNames('text-main flex items-center justify-center', className)}
            style={{
                minHeight,
            }}
            data-page-loading
            role="status"
            aria-label="Loading"
        >
            <span className="football-loading">
                <FootballIcon width={size} height={size} className="football-loading__ball" />
                <span className="football-loading__shadow" style={{ width: size * 0.6 }} />
            </span>
        </div>
    );
});
