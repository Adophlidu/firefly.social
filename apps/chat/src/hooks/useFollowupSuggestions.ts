import { useEffect, useState } from 'react';

import { fetchFollowupSuggestions } from '#/lib/api.js';

/**
 * Up to three things the user could say next, for the chips under a settled
 * reply. Fetched once per `messageId` while `enabled`; a `"pending"` answer
 * (the read model has not caught up with the reply yet) or a fetch failure
 * both come back as an empty list rather than an error — same as a reply
 * that genuinely has nothing to suggest. See firefly_agent's
 * `POST /api/sessions/:sessionId/suggestions`.
 */
export function useFollowupSuggestions(
    sessionId: string | null,
    messageId: string,
    enabled: boolean,
): readonly string[] {
    const [result, setResult] = useState<{ messageId: string; suggestions: readonly string[] } | null>(null);

    useEffect(() => {
        if (!enabled || !sessionId) return;

        let cancelled = false;
        void fetchFollowupSuggestions(sessionId)
            .then((response) => {
                if (cancelled) return;
                setResult({ messageId, suggestions: response.source === 'pending' ? [] : response.suggestions });
            })
            .catch(() => {
                if (cancelled) return;
                setResult({ messageId, suggestions: [] });
            });

        return () => {
            cancelled = true;
        };
    }, [enabled, messageId, sessionId]);

    return result?.messageId === messageId ? result.suggestions : [];
}
