import type { UserMessage } from '@dimensiondev/ui/UserMessage';
import { type ComponentProps, useEffect, useMemo, useState } from 'react';

import { getArtifactVersionObjectUrl, parsePinnedArtifactContentUrl } from '#/lib/artifacts.js';

type UserMessageValue = ComponentProps<typeof UserMessage>['message'];

/**
 * Library files in a sent message point at the agent's authenticated content URL, which an
 * `<img>` or the host previewer cannot load. Swaps each for a cached blob URL once fetched.
 */
export function useResolvedArtifactFiles(message: UserMessageValue): UserMessageValue {
    const [resolved, setResolved] = useState<ReadonlyMap<string, string>>(() => new Map());

    useEffect(() => {
        let cancelled = false;
        for (const part of message.parts) {
            if (part.type !== 'file' || !part.url || resolved.has(part.url)) continue;
            const ref = parsePinnedArtifactContentUrl(part.url);
            if (!ref) continue;
            const url = part.url;
            void getArtifactVersionObjectUrl({ ...ref, mediaType: part.mediaType ?? 'application/octet-stream' })
                .then((objectUrl) => {
                    if (!cancelled) setResolved((current) => new Map(current).set(url, objectUrl));
                })
                .catch(() => undefined);
        }
        return () => {
            cancelled = true;
        };
    }, [message.parts, resolved]);

    return useMemo(() => {
        if (!message.parts.some((part) => part.url && resolved.has(part.url))) return message;
        return {
            ...message,
            parts: message.parts.map((part) =>
                part.url && resolved.has(part.url) ? { ...part, url: resolved.get(part.url) } : part,
            ),
        };
    }, [message, resolved]);
}
