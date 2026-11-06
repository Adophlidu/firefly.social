'use client';

import { ValuePropBanner } from '@dimensiondev/ui/signed-out/ValuePropBanner';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useState } from 'react';

const noop = () => {};

interface Props {
    /** Preview width: the profile column on desktop, or a phone. */
    layout: 'mobile' | 'desktop';
}

const POSTS = ['w-2/3', 'w-full', 'w-4/5', 'w-3/5'] as const;

function PostSkeletons({ posts }: { posts: readonly string[] }) {
    return (
        <div className="flex flex-col gap-4 p-4 pb-0">
            {posts.map((width, index) => (
                <div key={index} className="flex gap-3">
                    <div className="size-10 shrink-0 rounded-full bg-bg" />
                    <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
                        <div className={cn('h-3 rounded-full bg-bg', width)} />
                        <div className="h-3 w-full rounded-full bg-bg" />
                        <div className="h-14 rounded-xl bg-lightBg" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export const ValuePropBannerDemo = memo(function ValuePropBannerDemo({ layout }: Props) {
    return (
        <div
            className={cn(
                'w-full overflow-hidden bg-primaryBottom',
                layout === 'mobile' ? 'max-w-sm' : 'max-w-[599px]',
            )}
        >
            <PostSkeletons posts={POSTS} />
            {/* Pull the fade up over the posts, the same overlap the profile column uses. */}
            <ValuePropBanner className="-mt-24" onConnect={noop} onGetApp={layout === 'mobile' ? noop : undefined} />
        </div>
    );
});

const LONG_FEED = [...POSTS, ...POSTS, ...POSTS];
/** Same idea as apps/web's REVEAL_AFTER_PX, scaled down to the preview's height. */
const DEMO_REVEAL_AFTER_PX = 120;

/** Scroll the preview: the banner slides in past DEMO_REVEAL_AFTER_PX and stays, even back at the top. */
export const ValuePropBannerRevealDemo = memo(function ValuePropBannerRevealDemo() {
    const [visible, setVisible] = useState(false);
    return (
        <div className="relative h-[480px] w-full max-w-[599px] overflow-hidden bg-primaryBottom">
            <div
                className="no-scrollbar h-full overflow-y-auto pb-48"
                onScroll={(event) => {
                    if (event.currentTarget.scrollTop > DEMO_REVEAL_AFTER_PX) setVisible(true);
                }}
            >
                <PostSkeletons posts={LONG_FEED} />
            </div>
            <ValuePropBanner className="absolute inset-x-0 bottom-0" visible={visible} onConnect={noop} />
        </div>
    );
});
