import '#/ShareButtonWithAnimation.css';

import { SendUpRightIcon } from '@dimensiondev/icons/SendUpRightIcon';
import { cn } from '@dimensiondev/utils/cn';
import { createContext, memo, use } from 'react';

export const ShareButtonWithAnimationContext = createContext(false);

interface ShareButtonWithAnimationProps {
    /** `md` (20px) for action bars, `lg` (24px) next to the `IconButton`s of a page header. */
    size?: 'md' | 'lg';
}

export const ShareButtonWithAnimation = memo(function ShareButtonWithAnimation({
    size = 'md',
}: ShareButtonWithAnimationProps) {
    const animate = use(ShareButtonWithAnimationContext);
    const iconSize = size === 'lg' ? 24 : 20;
    return (
        <span className={cn('relative inline-flex items-center justify-center', size === 'lg' ? 'size-6' : 'size-5')}>
            {/* Clipped to a circle 4px around the icon (the 28px hover circle at md) so the plane leaves and re-enters through its edge. */}
            <span className="absolute -inset-1 flex items-center justify-center overflow-hidden rounded-full">
                {animate ? (
                    <>
                        <span className="share-plane-trail share-plane-trail-1" />
                        <span className="share-plane-trail share-plane-trail-2" />
                    </>
                ) : null}
                <SendUpRightIcon
                    variant={animate ? 'filled' : 'outline'}
                    color={animate ? '#8e96ff' : undefined}
                    width={iconSize}
                    height={iconSize}
                    className={animate ? 'share-plane-flight' : undefined}
                />
            </span>
        </span>
    );
});
