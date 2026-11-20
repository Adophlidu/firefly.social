import { resolveAiQuotaUsage } from '@dimensiondev/ai-quota/helpers';
import { resolveUsageCheck, type UsageCheckTrigger } from '@dimensiondev/ai-quota/usageCheckPolicy';
import { takeUsageWarning } from '@dimensiondev/ai-quota/usageWarning';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useHostMessage } from '#/hooks/useHostMessage.js';
import { aiQuotaClient } from '#/lib/aiQuotaClient.js';
import { isHostAiQuotaInvalidateMessage, isHostAiQuotaMessage, requestHostAiQuota } from '#/lib/iframeBridge.js';
import { QuotaBlock, resolveQuotaBlock } from '#/lib/quotaBlock.js';

// How long a usage warning or `/usage` summary holds the disclaimer line before it swaps back.
const USAGE_LINE_HOLD_MS = 8000;

export type UsageCommandNotice =
    | {
          token: number;
          kind: 'summary';
          usage: ReturnType<typeof resolveAiQuotaUsage>;
          totalCredits: string;
          remainingCredits: string;
      }
    | { token: number; kind: 'error' };

interface UseAiUsageOptions {
    /** A blank chat has no disclaimer line, so it is never warned. */
    hasMessages: boolean;
    /** The error the thread shows; a quota failure in it locks the composer. */
    displayError: Error | undefined;
}

/**
 * The chat's AI credit state: the composer lock, the threshold warnings and
 * the `/usage` summary that borrow the disclaimer line.
 */
export function useAiUsage({ hasMessages, displayError }: UseAiUsageOptions) {
    // Standalone loads with no quota yet are not limited here.
    const [isUsageLimitReached, setIsUsageLimitReached] = useState(false);
    // A used percent to warn about briefly in place of the disclaimer line; `null` shows the disclaimer.
    const [usageWarningPercent, setUsageWarningPercent] = useState<number | null>(null);
    // `/usage` borrows that same line, then the disclaimer (or a still-active warning) returns.
    const [usageCommandNotice, setUsageCommandNotice] = useState<UsageCommandNotice | null>(null);
    const usageCommandRequestRef = useRef(0);
    // A quota failure the person has moved past (retried, or redeemed more credits);
    // the agent keeps its error until the next turn, so it is hidden instead.
    const [dismissedQuotaError, setDismissedQuotaError] = useState<Error | null>(null);

    const quotaErrorBlock = resolveQuotaBlock(displayError);
    const quotaErrorRef = useRef<Error | undefined>(undefined);
    quotaErrorRef.current = quotaErrorBlock ? displayError : undefined;
    const quotaBlock =
        (quotaErrorBlock && displayError !== dismissedQuotaError ? quotaErrorBlock : null) ??
        (isUsageLimitReached ? QuotaBlock.InsufficientCredits : null);

    const hasMessagesRef = useRef(hasMessages);
    hasMessagesRef.current = hasMessages;
    // Latest reported used percent; every check re-reads it before asking for a refetch.
    const usedPercentRef = useRef<number | null>(null);
    // Set when a check asks to evaluateWarning; the next quota update may show the reminder
    // once messages exist (a blank chat has no disclaimer line yet).
    const pendingEvaluateWarningRef = useRef(false);

    const applyUsageSnapshot = useCallback((limitReached: boolean, usedPercent: number | null | undefined) => {
        setIsUsageLimitReached(limitReached);
        usedPercentRef.current = limitReached ? null : (usedPercent ?? null);
        if (!limitReached && quotaErrorRef.current) setDismissedQuotaError(quotaErrorRef.current);
    }, []);

    // Warn once per newly crossed threshold.
    const warnUsage = useCallback(() => {
        const usedPercent = usedPercentRef.current;
        if (!hasMessagesRef.current || usedPercent === null) return;
        if (takeUsageWarning(usedPercent)) setUsageWarningPercent(usedPercent);
    }, []);

    const runUsageCheck = useCallback(
        (trigger: UsageCheckTrigger) => {
            const actions = resolveUsageCheck(trigger);
            if (actions.evaluateWarning) {
                pendingEvaluateWarningRef.current = true;
                warnUsage();
            }
            const applyFromClient = (force: boolean) => {
                void aiQuotaClient
                    .getQuota({ force })
                    .then((quota) => {
                        if (!actions.applyLimit) return;
                        const usage = resolveAiQuotaUsage(quota);
                        applyUsageSnapshot(usage.limitReached, usage.usedPercent);
                        if (actions.evaluateWarning || pendingEvaluateWarningRef.current) {
                            pendingEvaluateWarningRef.current = false;
                            warnUsage();
                        }
                    })
                    .catch(() => {
                        // Keep the last known limit; a turn failure still surfaces 402s.
                    });
            };

            if (actions.refresh === 'force') applyFromClient(true);
            else if (actions.refresh === 'throttled') applyFromClient(false);
            else if (actions.applyLimit) {
                const peeked = aiQuotaClient.peekQuota();
                if (peeked) {
                    const usage = resolveAiQuotaUsage(peeked);
                    applyUsageSnapshot(usage.limitReached, usage.usedPercent);
                } else {
                    applyFromClient(false);
                }
                // Embedded: also accept a host snapshot for an instant lock while the fetch lands.
                requestHostAiQuota();
            }
        },
        [applyUsageSnapshot, warnUsage],
    );

    useHostMessage(isHostAiQuotaInvalidateMessage, () => {
        void aiQuotaClient
            .getQuota({ force: true })
            .then((quota) => {
                const usage = resolveAiQuotaUsage(quota);
                applyUsageSnapshot(usage.limitReached, usage.usedPercent);
            })
            .catch(() => {});
    });
    useHostMessage(isHostAiQuotaMessage, ({ limitReached, usedPercent }) => {
        const actions = resolveUsageCheck('quota_push');
        if (actions.applyLimit) applyUsageSnapshot(limitReached, usedPercent);
        if (actions.evaluateWarning || pendingEvaluateWarningRef.current) {
            pendingEvaluateWarningRef.current = false;
            warnUsage();
        }
    });
    // After the listeners above, so the host's reply to `requestHostAiQuota` is heard.
    useEffect(() => {
        runUsageCheck('session_open');
    }, [runUsageCheck]);

    useEffect(() => {
        if (usageWarningPercent === null) return;
        const timer = window.setTimeout(() => setUsageWarningPercent(null), USAGE_LINE_HOLD_MS);
        return () => window.clearTimeout(timer);
    }, [usageWarningPercent]);

    const usageCommandToken = usageCommandNotice?.token ?? null;
    useEffect(() => {
        if (usageCommandToken === null) return;
        const timer = window.setTimeout(() => setUsageCommandNotice(null), USAGE_LINE_HOLD_MS);
        return () => window.clearTimeout(timer);
    }, [usageCommandToken]);

    // First message on a blank chat: warn + soft refresh. Later sends skip the check.
    const checkUsageOnSend = useCallback(() => {
        runUsageCheck(hasMessagesRef.current ? 'later_send' : 'new_chat_first_send');
    }, [runUsageCheck]);

    // `/usage`: a fresh quota, shown in place of the disclaimer. Only the latest request lands.
    const showUsageSummary = useCallback(() => {
        const requestId = usageCommandRequestRef.current + 1;
        usageCommandRequestRef.current = requestId;
        void aiQuotaClient
            .getQuota({ force: true })
            .then((quota) => {
                if (usageCommandRequestRef.current !== requestId) return;
                setUsageCommandNotice({
                    token: requestId,
                    kind: 'summary',
                    usage: resolveAiQuotaUsage(quota),
                    totalCredits: quota.totalCredits,
                    remainingCredits: quota.remainingCredits,
                });
            })
            .catch(() => {
                if (usageCommandRequestRef.current !== requestId) return;
                setUsageCommandNotice({ token: requestId, kind: 'error' });
            });
    }, []);

    const dismissQuotaError = useCallback(() => {
        if (displayError) setDismissedQuotaError(displayError);
    }, [displayError]);

    // The quota notice takes the line's place; a `/usage` summary wins over a warning.
    const visibleUsageCommandNotice = quotaBlock ? null : usageCommandNotice;
    const visibleUsageWarningPercent = quotaBlock || usageCommandNotice ? null : usageWarningPercent;

    return {
        /** What locks the composer, if anything. */
        quotaBlock,
        /** Set when `displayError` itself is a quota failure, dismissed or not. */
        quotaErrorBlock,
        usageCommandNotice: visibleUsageCommandNotice,
        usageWarningPercent: visibleUsageWarningPercent,
        checkUsageOnSend,
        showUsageSummary,
        dismissQuotaError,
    };
}
