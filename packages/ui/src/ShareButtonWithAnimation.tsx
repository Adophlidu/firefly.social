import '#/ShareButtonWithAnimation.css';

import { SendUpRightIcon } from '@dimensiondev/icons/SendUpRightIcon';
import { createContext, memo, use } from 'react';

export const ShareButtonWithAnimationContext = createContext(false);
export const ShareButtonWithAnimation = memo(function ShareButtonWithAnimation() {
    const animate = use(ShareButtonWithAnimationContext);
    return (
        <span className="relative inline-flex size-5 items-center justify-center">
            {/* Clipped to the 28px hover circle so the plane leaves and re-enters through its edge. */}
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
                    width={20}
                    height={20}
                    className={animate ? 'share-plane-flight' : undefined}
                />
            </span>
        </span>
    );
});
