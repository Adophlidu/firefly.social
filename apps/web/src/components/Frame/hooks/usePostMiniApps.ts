import { SUPPORTED_MULTIPLE_EMBED_SOURCES } from '@dimensiondev/constants/computed';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import { useMemo } from 'react';

import { isFrameEnabled } from '#/components/Frame/Layout.js';
import { checkIfHasRedPacket } from '#/components/Posts/PostBodyContent.js';
import { isFrameV2 } from '#/helpers/frame.js';
import { getPollIdFromLink } from '#/helpers/getPollIdFromLink.js';
import { resolveAllOembedUrls, resolveOembedUrl } from '#/helpers/resolveOembedUrl.js';
import { useClassifyPostLink, useClassifyPostLinks } from '#/hooks/useClassifyPostLink.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { Frame } from '#/types/frame.js';

export interface MiniAppEntry {
    frame: Frame;
    url: string;
}

export function getMiniAppInfo({ frame, url }: MiniAppEntry) {
    const hostname = parseUrl(url)?.hostname ?? url;
    if (isFrameV2(frame)) {
        return {
            hostname,
            name: frame.x_manifest?.frame.name || frame.button.action.name || hostname,
            iconUrl: frame.x_manifest?.frame.iconUrl || frame.button.action.splashImageUrl,
            previewUrl: frame.imageUrl,
            previewAspectRatio: '3 / 2',
        };
    }
    return {
        hostname,
        name: frame.title || hostname,
        iconUrl: frame.image.url,
        previewUrl: frame.image.url,
        previewAspectRatio: frame.aspectRatio === '1:1' ? '1 / 1' : '1.91 / 1',
    };
}

/**
 * The enabled frame / Mini App embeds of a post. Reads the same classify queries
 * PostLinks does, so it shares their cache instead of fetching again.
 */
export function usePostMiniApps(post: Post): MiniAppEntry[] {
    const urls = useMemo(() => resolveAllOembedUrls(post), [post]);
    const isMultiple = urls.length > 1 && SUPPORTED_MULTIPLE_EMBED_SOURCES.includes(post.source);

    const singleUrl = isMultiple ? null : resolveOembedUrl(post);
    // PostLinks renders nothing for a single embed next to a poll or a red packet.
    const hidesSingle = !!singleUrl && (!!getPollIdFromLink(singleUrl, post.source) || checkIfHasRedPacket(post));

    const { data: single } = useClassifyPostLink(hidesSingle ? null : singleUrl);
    const { data: multiple } = useClassifyPostLinks(isMultiple ? urls : []);

    return useMemo(() => {
        const items = isMultiple ? (multiple ?? []) : single && singleUrl ? [{ url: singleUrl, result: single }] : [];
        const seen = new Set<string>();
        const entries: MiniAppEntry[] = [];
        for (const { url, result } of items) {
            const frame = result.frame;
            if (!frame || !isFrameEnabled(frame)) continue;
            const key = frame.x_version === 1 ? frame.url : frame.x_url;
            if (seen.has(key)) continue;
            seen.add(key);
            entries.push({ frame, url });
        }
        return entries;
    }, [isMultiple, multiple, single, singleUrl]);
}
