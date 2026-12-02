// sessionStorage; a new key so the old localStorage `firefly-chat:usage-warning` mark is ignored.
const NOTICE_STORAGE_KEY = 'firefly-chat:usage-notice';

/** Used-percent marks in the notice tier that each remind once per browser session. */
export const USAGE_NOTICE_THRESHOLDS = [70, 80, 85] as const;
/** From here a reminder repeats every few completed turns. */
export const USAGE_WARNING_PERCENT = 90;
/** From here a reminder follows every completed turn. */
export const USAGE_CRITICAL_PERCENT = 97;
/** Completed turns between two warning-tier reminders. */
export const USAGE_WARNING_TURN_INTERVAL = 3;

export type UsageReminderLevel = 'notice' | 'warning' | 'critical';

/** How long each level holds the line; `null` stays until dismissed or the next send. */
export const USAGE_REMINDER_HOLD_MS: Record<UsageReminderLevel, number | null> = {
    notice: 8000,
    warning: 15000,
    critical: null,
};

/** The reminder level for a used percent, or `null` while there is plenty left. */
export function resolveUsageReminderLevel(usedPercent: number): UsageReminderLevel | null {
    if (usedPercent >= USAGE_CRITICAL_PERCENT) return 'critical';
    if (usedPercent >= USAGE_WARNING_PERCENT) return 'warning';
    if (usedPercent >= USAGE_NOTICE_THRESHOLDS[0]) return 'notice';
    return null;
}

/** The highest notice threshold `usedPercent` has reached, or `null` below the first one. */
export function resolveUsageNoticeThreshold(usedPercent: number): number | null {
    let reached: number | null = null;
    for (const threshold of USAGE_NOTICE_THRESHOLDS) {
        if (usedPercent >= threshold) reached = threshold;
    }

    return reached;
}

export interface UsageReminderState {
    /** Highest notice threshold already reminded about; persisted per browser session. */
    noticeMark: number | null;
    /** Completed turns since the last warning-tier reminder; `null` until the tier is entered. */
    warningTurns: number | null;
}

export interface UsageReminder {
    level: UsageReminderLevel;
    usedPercent: number;
}

export interface DecideUsageReminderInput {
    usedPercent: number;
    /** Agent turns completed since the last decision; `0` for a send-time check. */
    completedTurns: number;
    state: UsageReminderState;
}

/** Whether this usage report should remind, and the state to keep for the next one. */
export function decideUsageReminder({ usedPercent, completedTurns, state }: DecideUsageReminderInput): {
    reminder: UsageReminder | null;
    nextState: UsageReminderState;
} {
    const level = resolveUsageReminderLevel(usedPercent);
    // Leaving the warning tier (a redeem, or moving on to critical) re-arms its entry reminder.
    const warningTurns = level === 'warning' ? state.warningTurns : null;

    if (level === null) {
        // Back under the first threshold (a redeem): every notice threshold reminds again.
        return { reminder: null, nextState: { noticeMark: null, warningTurns: null } };
    }

    if (level === 'notice') {
        const threshold = resolveUsageNoticeThreshold(usedPercent)!;
        const shouldRemind = state.noticeMark === null || threshold > state.noticeMark;
        return {
            reminder: shouldRemind ? { level, usedPercent } : null,
            // Usage that drops lowers the mark, so the thresholds above it remind again.
            nextState: { noticeMark: threshold, warningTurns },
        };
    }

    if (level === 'warning') {
        if (warningTurns === null) {
            return { reminder: { level, usedPercent }, nextState: { noticeMark: state.noticeMark, warningTurns: 0 } };
        }
        const turns = warningTurns + completedTurns;
        if (turns >= USAGE_WARNING_TURN_INTERVAL) {
            return { reminder: { level, usedPercent }, nextState: { noticeMark: state.noticeMark, warningTurns: 0 } };
        }
        return { reminder: null, nextState: { noticeMark: state.noticeMark, warningTurns: turns } };
    }

    return {
        reminder: completedTurns > 0 ? { level, usedPercent } : null,
        nextState: { noticeMark: state.noticeMark, warningTurns },
    };
}

function resolveSessionStorage(storage?: Storage): Storage | null {
    if (storage) return storage;

    try {
        return typeof window === 'undefined' ? null : window.sessionStorage;
    } catch {
        // Storage access can throw (private browsing, blocked site data).
        return null;
    }
}

// Stands in when storage is unavailable, so notices still fire once per page.
let memoryNoticeMark: string | null = null;

/** The notice threshold already reminded about in this browser session. */
export function readUsageNoticeMark(storage?: Storage): number | null {
    const store = resolveSessionStorage(storage);
    let stored = memoryNoticeMark;
    try {
        if (store) stored = store.getItem(NOTICE_STORAGE_KEY);
    } catch {
        // Fall back to the in-memory mark.
    }

    const mark = stored === null ? null : Number(stored);
    return mark === null || Number.isNaN(mark) ? null : mark;
}

export function writeUsageNoticeMark(mark: number | null, storage?: Storage) {
    const store = resolveSessionStorage(storage);
    memoryNoticeMark = mark === null ? null : String(mark);

    try {
        if (mark === null) store?.removeItem(NOTICE_STORAGE_KEY);
        else store?.setItem(NOTICE_STORAGE_KEY, String(mark));
    } catch {
        // Keep the in-memory mark.
    }
}
