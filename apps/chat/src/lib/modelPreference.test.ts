import { describe, expect, it } from 'vitest';

import { getStoredModelId, setStoredModelId } from '#/lib/modelPreference.js';
import { CHAT_MODEL_IDS } from '#/lib/models.js';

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
    it('defaults to Flash when nothing was stored for the session', () => {
        expect(getStoredModelId('session-a', new FakeStorage())).toBe(CHAT_MODEL_IDS.flash);
    });

    it('restores the model previously picked for that session', () => {
        const storage = new FakeStorage();
        setStoredModelId('session-a', CHAT_MODEL_IDS.balanced, storage);
        expect(getStoredModelId('session-a', storage)).toBe(CHAT_MODEL_IDS.balanced);
    });

    it('keeps each session isolated', () => {
        const storage = new FakeStorage();
        setStoredModelId('session-a', CHAT_MODEL_IDS.balanced, storage);
        setStoredModelId('session-b', CHAT_MODEL_IDS.uncensored, storage);
        expect(getStoredModelId('session-a', storage)).toBe(CHAT_MODEL_IDS.balanced);
        expect(getStoredModelId('session-b', storage)).toBe(CHAT_MODEL_IDS.uncensored);
    });

    it('falls back to the default for unrecognized stored values', () => {
        const storage = new FakeStorage();
        storage.setItem('firefly-chat:model:session-a', 'not-a-real-model');
        expect(getStoredModelId('session-a', storage)).toBe(CHAT_MODEL_IDS.flash);
    });

    it('falls back to the given model when nothing was stored for the session', () => {
        expect(getStoredModelId('session-a', new FakeStorage(), CHAT_MODEL_IDS.balanced)).toBe(CHAT_MODEL_IDS.balanced);
    });

    it('resets obsolete provider preferences to Flash', () => {
        const storage = new FakeStorage();
        storage.setItem('firefly-chat:model:session-a', 'retired-provider/model');
        expect(getStoredModelId('session-a', storage, CHAT_MODEL_IDS.balanced)).toBe(CHAT_MODEL_IDS.flash);
        expect(storage.getItem('firefly-chat:model:session-a')).toBe(CHAT_MODEL_IDS.flash);
    });
});
