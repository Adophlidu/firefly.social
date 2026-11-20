import { resolveUsageWarningThreshold, takeUsageWarning } from '@dimensiondev/ai-quota/usageWarning';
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

describe('resolveUsageWarningThreshold', () => {
    it('returns the highest threshold reached', () => {
        expect(resolveUsageWarningThreshold(0)).toBeNull();
        expect(resolveUsageWarningThreshold(49)).toBeNull();
        expect(resolveUsageWarningThreshold(50)).toBe(50);
        expect(resolveUsageWarningThreshold(79)).toBe(70);
        expect(resolveUsageWarningThreshold(96)).toBe(95);
        expect(resolveUsageWarningThreshold(99)).toBe(99);
    });
});

describe('takeUsageWarning', () => {
    it('warns once per threshold crossed', () => {
        const storage = new FakeStorage();
        expect(takeUsageWarning(30, storage)).toBe(false);
        expect(takeUsageWarning(52, storage)).toBe(true);
        expect(takeUsageWarning(60, storage)).toBe(false);
        expect(takeUsageWarning(71, storage)).toBe(true);
        expect(takeUsageWarning(71, storage)).toBe(false);
    });

    it('warns at a higher threshold even when it skipped the ones between', () => {
        const storage = new FakeStorage();
        expect(takeUsageWarning(51, storage)).toBe(true);
        expect(takeUsageWarning(94, storage)).toBe(true);
    });

    it('reads the warned threshold back from storage', () => {
        const storage = new FakeStorage();
        storage.setItem('firefly-chat:usage-warning', '85');
        expect(takeUsageWarning(86, storage)).toBe(false);
        expect(takeUsageWarning(90, storage)).toBe(true);
    });

    it('lowers the mark when usage drops, so higher thresholds warn again', () => {
        const storage = new FakeStorage();
        expect(takeUsageWarning(91, storage)).toBe(true);
        // A redeem brings usage back down.
        expect(takeUsageWarning(55, storage)).toBe(false);
        expect(takeUsageWarning(91, storage)).toBe(true);
        expect(takeUsageWarning(10, storage)).toBe(false);
        expect(takeUsageWarning(50, storage)).toBe(true);
    });
});
