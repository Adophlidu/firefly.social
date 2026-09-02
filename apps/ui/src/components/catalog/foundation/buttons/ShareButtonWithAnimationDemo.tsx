'use client';

import { ShareButtonWithAnimation, ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { memo, useState } from 'react';

export const ShareButtonWithAnimationDemo = memo(function ShareButtonWithAnimationDemo() {
    const [hover, setHover] = useState(false);
    return (
        <div
            className="relative inline-flex min-h-10 min-w-10 items-center justify-center"
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
        >
            <ShareButtonWithAnimationContext.Provider value={hover}>
                <ShareButtonWithAnimation />
            </ShareButtonWithAnimationContext.Provider>
        </div>
    );
});
