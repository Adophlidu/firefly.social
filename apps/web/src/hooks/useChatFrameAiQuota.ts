'use client';

import { type RefObject, useCallback, useEffect, useRef } from 'react';

import { resolveAiQuotaUsage } from '#/helpers/aiQuota.js';
import { AI_QUOTA_INVALIDATE_EVENT, useAiQuota } from '#/hooks/useChatAccess.js';

/**
 * Mirrors the host's AI quota into a chat iframe: posts `ai-quota` whenever the usage changes (an
 * instant lock in the composer), and `ai-quota-invalidate` when the host force-refreshed it, so
 * the frame drops its own cached copy too. The returned posters are stable; call them from a
 * `request-ai-quota` or a finished turn.
 */
export function useChatFrameAiQuota(iframeRef: RefObject<HTMLIFrameElement | null>) {
    const { data: aiQuota } = useAiQuota();
    const { limitReached, usedPercent } = aiQuota ? resolveAiQuotaUsage(aiQuota) : {};
    const usageRef = useRef({ limitReached, usedPercent });
    usageRef.current = { limitReached, usedPercent };

    const postAiQuota = useCallback(() => {
        const usage = usageRef.current;
        if (usage.limitReached === undefined) return;
        iframeRef.current?.contentWindow?.postMessage(
            {
                source: 'firefly-web',
                type: 'ai-quota',
                limitReached: usage.limitReached,
                usedPercent: usage.usedPercent,
            },
            window.location.origin,
        );
    }, [iframeRef]);

    const postAiQuotaInvalidate = useCallback(() => {
        iframeRef.current?.contentWindow?.postMessage(
            { source: 'firefly-web', type: 'ai-quota-invalidate' },
            window.location.origin,
        );
    }, [iframeRef]);

    useEffect(() => {
        postAiQuota();
    }, [limitReached, usedPercent, postAiQuota]);

    useEffect(() => {
        window.addEventListener(AI_QUOTA_INVALIDATE_EVENT, postAiQuotaInvalidate);
        return () => window.removeEventListener(AI_QUOTA_INVALIDATE_EVENT, postAiQuotaInvalidate);
    }, [postAiQuotaInvalidate]);

    return { postAiQuota, postAiQuotaInvalidate };
}
