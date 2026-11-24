import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import type { ReactNode } from 'react';

import { FrameLayout as FrameLayoutV1 } from '#/components/Frame/V1/Layout.js';
import { FrameLayout as FrameLayoutV2 } from '#/components/Frame/V2/Layout.js';
import { isFrameV1, isFrameV2 } from '#/helpers/frame.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { Frame } from '#/types/frame.js';

interface FrameLayoutProps {
    frame: Frame;
    post: Post;
    children?: ReactNode;
}

/** Whether the frame's version is switched on by env, i.e. FrameLayout will render it. */
export function isFrameEnabled(frame: Frame) {
    if (isFrameV2(frame)) return envs.external.NEXT_PUBLIC_FRAME_V2 === STATUS.Enabled;
    if (isFrameV1(frame)) return envs.external.NEXT_PUBLIC_FRAME_V1 === STATUS.Enabled;
    return false;
}

export function FrameLayout({ frame, post, children }: FrameLayoutProps) {
    if (isFrameV2(frame) && envs.external.NEXT_PUBLIC_FRAME_V2 === STATUS.Enabled) {
        return <FrameLayoutV2 frame={frame} post={post} />;
    }

    if (isFrameV1(frame) && envs.external.NEXT_PUBLIC_FRAME_V1 === STATUS.Enabled) {
        return (
            <FrameLayoutV1 frame={frame} post={post}>
                {children}
            </FrameLayoutV1>
        );
    }

    return null;
}
