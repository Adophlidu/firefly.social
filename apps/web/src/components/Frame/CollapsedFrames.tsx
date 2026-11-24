'use client';

import { MiniAppChip, type MiniAppChipApp } from '@dimensiondev/ui/post-links/MiniAppChip';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { memo, useMemo, useState } from 'react';

import { FrameLayout, isFrameEnabled } from '#/components/Frame/Layout.js';
import { useOpenMiniApp } from '#/components/Frame/V2/Card.js';
import { FrameSwiper } from '#/components/Posts/FrameSwiper.js';
import { isFrameV2 } from '#/helpers/frame.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { Frame, FrameV2 } from '#/types/frame.js';

interface FrameEntry {
    frame: Frame;
    url: string;
}

function toChipApp({ frame, url }: FrameEntry): MiniAppChipApp {
    const hostname = parseUrl(url)?.hostname ?? url;
    if (isFrameV2(frame)) {
        return {
            name: frame.x_manifest?.frame.name || frame.button.action.name || hostname,
            iconUrl: frame.x_manifest?.frame.iconUrl || frame.button.action.splashImageUrl,
        };
    }
    return { name: frame.title || hostname, iconUrl: frame.image.url };
}

const MiniAppLaunchChip = memo(function MiniAppLaunchChip({ entry, post }: { entry: FrameEntry; post: Post }) {
    const onOpen = useOpenMiniApp(post, entry.frame as FrameV2);
    const apps = useMemo(() => [toChipApp(entry)], [entry]);
    return <MiniAppChip apps={apps} onOpen={onOpen} />;
});

interface CollapsedFramesProps {
    frames: FrameEntry[];
    post: Post;
}

/**
 * Feed stand-in for frame embeds: a one-line chip instead of the full card.
 * A single mini app (V2) launches straight into the viewer modal; V1 frames
 * and multiple embeds expand inline into the full cards.
 */
export const CollapsedFrames = memo<CollapsedFramesProps>(function CollapsedFrames({ frames, post }) {
    const [expanded, setExpanded] = useState(false);
    const enabled = useMemo(() => frames.filter((x) => isFrameEnabled(x.frame)), [frames]);
    const apps = useMemo(() => enabled.map(toChipApp), [enabled]);

    if (!enabled.length) return null;

    if (expanded) {
        return enabled.length > 1 ? (
            <FrameSwiper frames={enabled} post={post} />
        ) : (
            <FrameLayout frame={enabled[0].frame} post={post} />
        );
    }

    if (enabled.length === 1 && isFrameV2(enabled[0].frame)) {
        return <MiniAppLaunchChip entry={enabled[0]} post={post} />;
    }

    return <MiniAppChip apps={apps} onOpen={() => setExpanded(true)} />;
});
