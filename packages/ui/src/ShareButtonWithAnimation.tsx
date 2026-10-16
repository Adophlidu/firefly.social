import '#/ShareButtonWithAnimation.css';

import { SendIcon } from '@dimensiondev/icons/SendIcon';
import { createContext, memo, use, useRef } from 'react';

export const ShareButtonWithAnimationContext = createContext(false);
export const ShareButtonWithAnimation = memo(function ShareButtonWithAnimation() {
    const ref = useRef<HTMLElement>(null);
    const hover = use(ShareButtonWithAnimationContext);
    const animate = hover;
    return (
        <span ref={ref} className={animate ? 'size-6' : 'size-6 pt-0.5'}>
            {animate ? (
                <span className="absolute -ml-4 -mt-0.5 size-6" style={{ clipPath: 'circle(40% at 50% 50%)' }}>
                    <SendIcon
                        variant="filled"
                        color="#8e96ff"
                        width={27}
                        height={27}
                        className="airplane-r1-animation"
                    />
                    <SendIcon
                        variant="filled"
                        color="#8e96ff"
                        width={27}
                        height={27}
                        className="airplane-r2-animation absolute top-0"
                    />
                </span>
            ) : (
                <SendIcon width={20} height={20} />
            )}
        </span>
    );
});
