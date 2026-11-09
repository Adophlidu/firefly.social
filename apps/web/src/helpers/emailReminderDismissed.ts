const EMAIL_REMINDER_DISMISSED_KEY = 'firefly:email-reminder-dismissed';

function getStorage() {
    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        return null;
    }
}

function readAll(): Record<string, boolean> {
    try {
        const raw = getStorage()?.getItem(EMAIL_REMINDER_DISMISSED_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
    } catch {
        return {};
    }
}

/** Whether this account dismissed the "add an email" reminder banner (#11616). */
export function isEmailReminderDismissed(accountId: string) {
    return readAll()[accountId] === true;
}

/** Kept per account, so a different account still gets reminded. */
export function dismissEmailReminder(accountId: string) {
    const all = readAll();
    if (all[accountId]) return;
    all[accountId] = true;

    try {
        getStorage()?.setItem(EMAIL_REMINDER_DISMISSED_KEY, JSON.stringify(all));
    } catch {
        // Storage full or blocked: the banner simply shows again next visit.
    }
}
