/**
 * When chat should ask for quota, warn about a threshold, or lock on limit reached.
 * Call sites stay thin: pick a trigger, apply the returned actions.
 */

export type UsageCheckTrigger =
    | 'session_open'
    | 'new_chat_first_send'
    | 'later_send'
    | 'agent_turn_complete'
    | 'quota_push';

/** `false` = use whatever is already cached; `throttled` / `force` ask for a (soft / hard) refetch. */
export type UsageRefreshMode = false | 'throttled' | 'force';

export interface UsageCheckActions {
    refresh: UsageRefreshMode;
    /** Cross a usage-warning threshold and show the disclaimer-line reminder. */
    evaluateWarning: boolean;
    /** Apply host/client `limitReached` (or request a cache replay so it can). */
    applyLimit: boolean;
}

const POLICY: Record<UsageCheckTrigger, UsageCheckActions> = {
    // Replay the cached quota so an already-exhausted account locks the composer.
    session_open: { refresh: false, evaluateWarning: false, applyLimit: true },
    // One reminder opportunity when a blank chat's first message goes out.
    new_chat_first_send: { refresh: 'throttled', evaluateWarning: true, applyLimit: true },
    // Mid-thread sends rely on the last known limit / a 402 from the agent.
    later_send: { refresh: false, evaluateWarning: false, applyLimit: false },
    // Billing just landed; bypass the soft TTL, then count the turn toward the reminder cadence.
    agent_turn_complete: { refresh: 'force', evaluateWarning: true, applyLimit: true },
    // Host pushed a quota update: always apply limit; warning only if a prior check asked for it.
    quota_push: { refresh: false, evaluateWarning: false, applyLimit: true },
};

/** Resolve what a usage-check trigger should do. Edit `POLICY` to change behavior. */
export function resolveUsageCheck(trigger: UsageCheckTrigger): UsageCheckActions {
    return POLICY[trigger];
}
