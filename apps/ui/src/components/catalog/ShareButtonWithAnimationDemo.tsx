'use client';

import { ShareButtonWithAnimation, ShareButtonWithAnimationContext } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { memo, useState } from 'react';

export const ShareButtonWithAnimationDemo = memo(function ShareButtonWithAnimationDemo() {
    const [hover, setHover] = useState(false);
    return (
        <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
            <ShareButtonWithAnimationContext value={hover}>
                <ShareButtonWithAnimation />
            </ShareButtonWithAnimationContext>
        </div>
    );
});
