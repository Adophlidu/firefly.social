import { describe, expect, it } from 'vitest';

import { getStoredModelId, setStoredModelId } from '#/lib/modelPreference.js';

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

describe('modelPreference', () => {
    it('defaults to Terra when nothing was stored for the session', () => {
        expect(getStoredModelId('session-a', new FakeStorage())).toBe('Terra');
    });

    it('restores the model previously picked for that session', () => {
        const storage = new FakeStorage();
        setStoredModelId('session-a', 'Luna', storage);
        expect(getStoredModelId('session-a', storage)).toBe('Luna');
    });

    it('keeps each session isolated', () => {
        const storage = new FakeStorage();
        setStoredModelId('session-a', 'Luna', storage);
        setStoredModelId('session-b', 'DeepSeek V4 Flash', storage);
        expect(getStoredModelId('session-a', storage)).toBe('Luna');
        expect(getStoredModelId('session-b', storage)).toBe('DeepSeek V4 Flash');
    });

    it('falls back to the default for unrecognized stored values', () => {
        const storage = new FakeStorage();
        storage.setItem('firefly-chat:model:session-a', 'not-a-real-model');
        expect(getStoredModelId('session-a', storage)).toBe('Terra');
    });
});
