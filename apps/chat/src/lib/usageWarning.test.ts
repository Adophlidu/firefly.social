import {
    decideUsageReminder,
    readUsageNoticeMark,
    resolveUsageNoticeThreshold,
    resolveUsageReminderLevel,
    type UsageReminderState,
    writeUsageNoticeMark,
} from '@dimensiondev/ai-quota/usageWarning';
import { describe, expect, it } from 'vitest';

class FakeStorage implements Storage {
    private readonly map = new Map<string, string>();

    get length() {
        return this.map.size;
    }

    clear() {
        this.map.clear();
    }

    getItem(key: string) {
        return this.map.get(key) ?? null;
    }

    key(index: number) {
        return [...this.map.keys()][index] ?? null;
    }

    removeItem(key: string) {
        this.map.delete(key);
    }

    setItem(key: string, value: string) {
        this.map.set(key, value);
    }
}

class ThrowingStorage extends FakeStorage {
    override getItem(): string | null {
        throw new Error('blocked');
    }

    override setItem() {
        throw new Error('blocked');
    }

    override removeItem() {
        throw new Error('blocked');
    }
}

const INITIAL: UsageReminderState = { noticeMark: null, warningTurns: null };

/** Feeds a sequence of checks through the decision, returning which levels reminded. */
function run(checks: Array<{ usedPercent: number; completedTurns?: number }>, state = INITIAL) {
    const reminders: Array<string | null> = [];
    for (const { usedPercent, completedTurns = 0 } of checks) {
        const result = decideUsageReminder({ usedPercent, completedTurns, state });
        reminders.push(result.reminder?.level ?? null);
        state = result.nextState;
    }

    return { reminders, state };
}

describe('resolveUsageReminderLevel', () => {
    it('maps the boundaries to tiers', () => {
        expect(resolveUsageReminderLevel(0)).toBeNull();
        expect(resolveUsageReminderLevel(50)).toBeNull();
        expect(resolveUsageReminderLevel(69)).toBeNull();
        expect(resolveUsageReminderLevel(70)).toBe('notice');
        expect(resolveUsageReminderLevel(89)).toBe('notice');
        expect(resolveUsageReminderLevel(90)).toBe('warning');
        expect(resolveUsageReminderLevel(96)).toBe('warning');
        expect(resolveUsageReminderLevel(97)).toBe('critical');
        expect(resolveUsageReminderLevel(99)).toBe('critical');
    });
});

describe('resolveUsageNoticeThreshold', () => {
    it('returns the highest notice threshold reached', () => {
        expect(resolveUsageNoticeThreshold(69)).toBeNull();
        expect(resolveUsageNoticeThreshold(70)).toBe(70);
        expect(resolveUsageNoticeThreshold(84)).toBe(80);
        expect(resolveUsageNoticeThreshold(89)).toBe(85);
    });
});

describe('decideUsageReminder', () => {
    it('stays silent below 70%', () => {
        expect(run([{ usedPercent: 50 }, { usedPercent: 69, completedTurns: 1 }]).reminders).toEqual([null, null]);
    });

    it('reminds once per notice threshold', () => {
        const { reminders } = run([
            { usedPercent: 70 },
            { usedPercent: 72, completedTurns: 1 },
            { usedPercent: 79, completedTurns: 1 },
            { usedPercent: 80, completedTurns: 1 },
            { usedPercent: 89, completedTurns: 1 },
            { usedPercent: 89, completedTurns: 1 },
        ]);
        expect(reminders).toEqual(['notice', null, null, 'notice', 'notice', null]);
    });

    it('reminds at a higher threshold even when it skipped the ones between', () => {
        expect(run([{ usedPercent: 71 }, { usedPercent: 86 }]).reminders).toEqual(['notice', 'notice']);
    });

    it('resets the notice mark after usage drops below 70%', () => {
        const { reminders } = run([{ usedPercent: 81 }, { usedPercent: 40 }, { usedPercent: 81 }]);
        expect(reminders).toEqual(['notice', null, 'notice']);
    });

    it('reminds on entering the warning tier, then every third completed turn', () => {
        const { reminders } = run([
            { usedPercent: 90 },
            { usedPercent: 91, completedTurns: 1 },
            { usedPercent: 92, completedTurns: 1 },
            { usedPercent: 92, completedTurns: 1 },
            { usedPercent: 93, completedTurns: 1 },
            { usedPercent: 93, completedTurns: 1 },
            { usedPercent: 96, completedTurns: 1 },
        ]);
        expect(reminders).toEqual(['warning', null, null, 'warning', null, null, 'warning']);
    });

    it('does not count send-time checks as turns in the warning tier', () => {
        const { reminders } = run([{ usedPercent: 90 }, { usedPercent: 90 }, { usedPercent: 90 }, { usedPercent: 90 }]);
        expect(reminders).toEqual(['warning', null, null, null]);
    });

    it('counts turns carried over from a failed check', () => {
        const { reminders } = run([{ usedPercent: 91 }, { usedPercent: 91, completedTurns: 3 }]);
        expect(reminders).toEqual(['warning', 'warning']);
    });

    it('reminds after every completed turn in the critical tier, not on a send', () => {
        const { reminders } = run([
            { usedPercent: 97 },
            { usedPercent: 97, completedTurns: 1 },
            { usedPercent: 98, completedTurns: 1 },
            { usedPercent: 99, completedTurns: 1 },
        ]);
        expect(reminders).toEqual([null, 'critical', 'critical', 'critical']);
    });

    it('re-arms the warning entry after a redeem out of the tier', () => {
        const { reminders } = run([{ usedPercent: 92 }, { usedPercent: 60 }, { usedPercent: 92, completedTurns: 1 }]);
        expect(reminders).toEqual(['warning', null, 'warning']);
    });

    it('carries the reminded percent', () => {
        const { reminder } = decideUsageReminder({ usedPercent: 98, completedTurns: 1, state: INITIAL });
        expect(reminder).toEqual({ level: 'critical', usedPercent: 98 });
    });
});

describe('usage notice mark storage', () => {
    it('round-trips through storage under the new key', () => {
        const storage = new FakeStorage();
        expect(readUsageNoticeMark(storage)).toBeNull();
        writeUsageNoticeMark(80, storage);
        expect(storage.getItem('firefly-chat:usage-notice')).toBe('80');
        expect(readUsageNoticeMark(storage)).toBe(80);
        writeUsageNoticeMark(null, storage);
        expect(readUsageNoticeMark(storage)).toBeNull();
    });

    it('ignores the old localStorage key', () => {
        const storage = new FakeStorage();
        storage.setItem('firefly-chat:usage-warning', '85');
        expect(readUsageNoticeMark(storage)).toBeNull();
    });

    it('falls back to an in-memory mark when storage throws', () => {
        const storage = new ThrowingStorage();
        writeUsageNoticeMark(85, storage);
        expect(readUsageNoticeMark(storage)).toBe(85);
        writeUsageNoticeMark(null, storage);
        expect(readUsageNoticeMark(storage)).toBeNull();
    });
});
