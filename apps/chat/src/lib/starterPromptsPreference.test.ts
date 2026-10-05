import { describe, expect, it } from 'vitest';

import { getStarterPromptsDismissed, setStarterPromptsDismissed } from '#/lib/starterPromptsPreference.js';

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

    override setItem(): void {
        throw new Error('blocked');
    }
}

describe('starterPromptsPreference', () => {
    it('is not dismissed by default', () => {
        expect(getStarterPromptsDismissed(new FakeStorage())).toBe(false);
    });

    it('remembers a dismissal', () => {
        const storage = new FakeStorage();
        setStarterPromptsDismissed(storage);
        expect(getStarterPromptsDismissed(storage)).toBe(true);
    });

    it('treats blocked storage as not dismissed', () => {
        const storage = new ThrowingStorage();
        expect(() => setStarterPromptsDismissed(storage)).not.toThrow();
        expect(getStarterPromptsDismissed(storage)).toBe(false);
    });
});
