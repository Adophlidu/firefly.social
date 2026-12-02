'use client';

import { parsePostDraftCardPayload, PostDraftCard } from '@dimensiondev/ui/PostDraftCard';
import type { ReactNode } from 'react';

import { isEmbedded, requestHostOpenComposer } from '#/lib/iframeBridge.js';

/**
 * The post draft with "Edit & publish". Only inside the Firefly host, which owns the composer;
 * a standalone chat and a compact card keep the Copy-only card.
 */
export function renderPostDraftClientCard(
    name: string,
    payload: Record<string, unknown>,
    options?: { compact?: boolean },
): ReactNode | undefined {
    if (name !== '@firefly/post-draft' || options?.compact || !isEmbedded()) return undefined;
    const data = parsePostDraftCardPayload(payload);
    if (!data) return null;
    return <PostDraftCard data={data} onOpenComposer={requestHostOpenComposer} />;
}
