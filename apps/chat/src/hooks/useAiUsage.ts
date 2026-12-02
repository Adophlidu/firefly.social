import { resolveAiQuotaUsage } from '@dimensiondev/ai-quota/helpers';
import { resolveUsageCheck, type UsageCheckTrigger } from '@dimensiondev/ai-quota/usageCheckPolicy';
import {
    decideUsageReminder,
    readUsageNoticeMark,
    USAGE_REMINDER_HOLD_MS,
    type UsageReminderLevel,
    writeUsageNoticeMark,
} from '@dimensiondev/ai-quota/usageWarning';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useHostMessage } from '#/hooks/useHostMessage.js';
import { aiQuotaClient } from '#/lib/aiQuotaClient.js';
import { isHostAiQuotaInvalidateMessage, isHostAiQuotaMessage, requestHostAiQuota } from '#/lib/iframeBridge.js';
import { QuotaBlock, resolveQuotaBlock } from '#/lib/quotaBlock.js';

// How long a `/usage` summary holds the line before it swaps back.
const USAGE_LINE_HOLD_MS = 8000;

export interface UsageWarning {
    level: UsageReminderLevel;
    usedPercent: number;
    /** Unknown when the reminder came from a host snapshot. */
    remainingCredits?: string;
}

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
    // A usage reminder above the composer; `null` shows nothing (or the incognito line).
    const [usageWarning, setUsageWarning] = useState<UsageWarning | null>(null);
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
    // Completed agent turns not yet fed to a reminder decision (a failed fetch carries them over).
    const uncountedTurnsRef = useRef(0);
    // Turns since the last warning-tier reminder; in memory for this chat only.
    const warningTurnsRef = useRef<number | null>(null);

    const applyUsageSnapshot = useCallback((limitReached: boolean, usedPercent: number | null | undefined) => {
        setIsUsageLimitReached(limitReached);
        usedPercentRef.current = limitReached ? null : (usedPercent ?? null);
        if (!limitReached && quotaErrorRef.current) setDismissedQuotaError(quotaErrorRef.current);
    }, []);

    // Remind per tier: notice thresholds once a session, warning every few turns, critical every turn.
    // Only a client fetch counts turns; a host snapshot may predate the turn's billing.
    const warnUsage = useCallback((fromFetch?: { remainingCredits: string }) => {
        const usedPercent = usedPercentRef.current;
        // Exhausted: the lock takes over, so earlier turns no longer count.
        if (usedPercent === null) uncountedTurnsRef.current = 0;
        if (!hasMessagesRef.current || usedPercent === null) return;
        const completedTurns = fromFetch ? uncountedTurnsRef.current : 0;
        if (fromFetch) uncountedTurnsRef.current = 0;
        const noticeMark = readUsageNoticeMark();
        const { reminder, nextState } = decideUsageReminder({
            usedPercent,
            completedTurns,
            state: { noticeMark, warningTurns: warningTurnsRef.current },
        });
        warningTurnsRef.current = nextState.warningTurns;
        if (nextState.noticeMark !== noticeMark) writeUsageNoticeMark(nextState.noticeMark);
        if (reminder) setUsageWarning({ ...reminder, remainingCredits: fromFetch?.remainingCredits });
    }, []);

    const runUsageCheck = useCallback(
        (trigger: UsageCheckTrigger) => {
            const actions = resolveUsageCheck(trigger);
            const isTurnComplete = trigger === 'agent_turn_complete';
            if (isTurnComplete) uncountedTurnsRef.current += 1;
            // A completed turn is judged only on the fresh quota below, never the pre-fetch value.
            if (actions.evaluateWarning && !isTurnComplete) {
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
                            warnUsage({ remainingCredits: quota.remainingCredits });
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

    // Each reminder restarts its level's hold; critical has none and stays until dismissed or a send.
    useEffect(() => {
        const holdMs = usageWarning ? USAGE_REMINDER_HOLD_MS[usageWarning.level] : null;
        if (holdMs === null) return;
        const timer = window.setTimeout(() => setUsageWarning(null), holdMs);
        return () => window.clearTimeout(timer);
    }, [usageWarning]);

    const usageCommandToken = usageCommandNotice?.token ?? null;
    useEffect(() => {
        if (usageCommandToken === null) return;
        const timer = window.setTimeout(() => setUsageCommandNotice(null), USAGE_LINE_HOLD_MS);
        return () => window.clearTimeout(timer);
    }, [usageCommandToken]);

    // First message on a blank chat: warn + soft refresh. Later sends skip the check.
    const checkUsageOnSend = useCallback(() => {
        setUsageWarning((warning) => (warning?.level === 'critical' ? null : warning));
        runUsageCheck(hasMessagesRef.current ? 'later_send' : 'new_chat_first_send');
    }, [runUsageCheck]);

    // An agent turn settled: billing landed, so refetch and count the turn toward the reminders.
    const checkUsageOnTurnComplete = useCallback(() => {
        runUsageCheck('agent_turn_complete');
    }, [runUsageCheck]);

    const dismissUsageWarning = useCallback(() => setUsageWarning(null), []);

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
    const visibleUsageWarning = quotaBlock || usageCommandNotice ? null : usageWarning;

    return {
        /** What locks the composer, if anything. */
        quotaBlock,
        /** Set when `displayError` itself is a quota failure, dismissed or not. */
        quotaErrorBlock,
        usageCommandNotice: visibleUsageCommandNotice,
        usageWarning: visibleUsageWarning,
        checkUsageOnSend,
        checkUsageOnTurnComplete,
        dismissUsageWarning,
        showUsageSummary,
        dismissQuotaError,
    };
}
