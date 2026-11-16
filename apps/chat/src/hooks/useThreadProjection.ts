import { useLingui } from '@lingui/react/macro';
import type { EveMessage } from 'eve/client';
import { useCallback, useMemo, useState } from 'react';

import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { clearSession, compactSession } from '#/lib/api.js';
import { createClearCommandMessage, isClearCommandMessage, localClearCommandMessageId } from '#/lib/clearCommand.js';
import {
    createCompactCommandMessage,
    isCompactCommandMessage,
    localCompactCommandMessageId,
} from '#/lib/compactCommand.js';

/**
 * The messages the thread shows: the agent's, minus turns a regenerate
 * replaced, with stand-ins for a `/clear` or `/compact` the store has not
 * projected yet.
 */
export function useThreadProjection(messages: readonly EveMessage[]) {
    const { t } = useLingui();
    const enqueueSnackbar = useEnqueueSnackbar();
    // A `/clear` whose `context.cleared` has not reached the store yet: hide
    // the turns it dropped and show the command in their place.
    const [localClear, setLocalClear] = useState<{ hiddenIds: ReadonlySet<string>; message: EveMessage } | null>(null);
    // Turns a regenerate replaced; `/history` already leaves them out on reopen.
    const [regeneratedIds, setRegeneratedIds] = useState<ReadonlySet<string>>(() => new Set());
    // A `/compact` whose `compaction.completed` has not reached the store yet.
    const [localCompact, setLocalCompact] = useState<{ knownIds: ReadonlySet<string>; message: EveMessage } | null>(
        null,
    );

    const visibleMessages = useMemo(() => {
        let next = regeneratedIds.size ? messages.filter((message) => !regeneratedIds.has(message.id)) : messages;
        if (localClear) {
            const kept = next.filter((message) => !localClear.hiddenIds.has(message.id));
            // Once the reducer has projected the clear itself, drop the stand-in.
            next = kept.some(isClearCommandMessage) ? kept : [localClear.message, ...kept];
        }
        if (!localCompact) return next;
        // Once this compaction is projected, drop the stand-in. An older
        // `/compact` already in the thread does not count.
        const projected = next.some(
            (message) => isCompactCommandMessage(message) && !localCompact.knownIds.has(message.id),
        );
        return projected ? next : [...next, localCompact.message];
    }, [localClear, localCompact, messages, regeneratedIds]);

    const hideRegenerated = useCallback((ids: ReadonlySet<string>) => {
        setRegeneratedIds((previous) => new Set([...previous, ...ids]));
    }, []);
    // The resend failed; the old turn comes back.
    const unhideRegenerated = useCallback((ids: ReadonlySet<string>) => {
        setRegeneratedIds((previous) => new Set([...previous].filter((id) => !ids.has(id))));
    }, []);

    const compactThread = async (sessionId: string) => {
        try {
            await compactSession(sessionId);
            setLocalCompact({
                knownIds: new Set(messages.filter(isCompactCommandMessage).map((message) => message.id)),
                message: createCompactCommandMessage(localCompactCommandMessageId()),
            });
        } catch (error) {
            enqueueSnackbar(error instanceof Error ? error.message : t`Compact failed.`, { variant: 'error' });
        }
    };

    const clearThread = async (sessionId: string) => {
        try {
            await clearSession(sessionId);
            setLocalCompact(null);
            setLocalClear({
                hiddenIds: new Set(messages.map((message) => message.id)),
                message: createClearCommandMessage(localClearCommandMessageId()),
            });
        } catch (error) {
            enqueueSnackbar(error instanceof Error ? error.message : t`Clear failed.`, { variant: 'error' });
        }
    };

    return { visibleMessages, hideRegenerated, unhideRegenerated, compactThread, clearThread };
}
