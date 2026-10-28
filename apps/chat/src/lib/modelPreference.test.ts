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
    it('defaults to Sol when nothing was stored for the session', () => {
        expect(getStoredModelId('session-a', new FakeStorage())).toBe(CHAT_MODEL_IDS.sol);
    });

    it('restores the model previously picked for that session', () => {
        const storage = new FakeStorage();
        setStoredModelId('session-a', CHAT_MODEL_IDS.luna, storage);
        expect(getStoredModelId('session-a', storage)).toBe(CHAT_MODEL_IDS.luna);
    });

    it('keeps each session isolated', () => {
        const storage = new FakeStorage();
        setStoredModelId('session-a', CHAT_MODEL_IDS.luna, storage);
        setStoredModelId('session-b', CHAT_MODEL_IDS.deepseekFlash, storage);
        expect(getStoredModelId('session-a', storage)).toBe(CHAT_MODEL_IDS.luna);
        expect(getStoredModelId('session-b', storage)).toBe(CHAT_MODEL_IDS.deepseekFlash);
    });

    it('falls back to the default for unrecognized stored values', () => {
        const storage = new FakeStorage();
        storage.setItem('firefly-chat:model:session-a', 'not-a-real-model');
        expect(getStoredModelId('session-a', storage)).toBe(CHAT_MODEL_IDS.sol);
    });

    it('falls back to the given model when nothing was stored for the session', () => {
        expect(getStoredModelId('session-a', new FakeStorage(), CHAT_MODEL_IDS.luna)).toBe(CHAT_MODEL_IDS.luna);
    });

    it('migrates legacy display names to backend allowlist keys', () => {
        const storage = new FakeStorage();
        storage.setItem('firefly-chat:model:session-a', 'Luna');
        storage.setItem('firefly-chat:model:session-b', 'DeepSeek V4 Flash');
        storage.setItem('firefly-chat:model:session-c', 'Terra');

        expect(getStoredModelId('session-a', storage)).toBe(CHAT_MODEL_IDS.luna);
        expect(getStoredModelId('session-b', storage)).toBe(CHAT_MODEL_IDS.deepseekFlash);
        expect(getStoredModelId('session-c', storage)).toBe(CHAT_MODEL_IDS.sol);
        expect(storage.getItem('firefly-chat:model:session-a')).toBe(CHAT_MODEL_IDS.luna);
        expect(storage.getItem('firefly-chat:model:session-b')).toBe(CHAT_MODEL_IDS.deepseekFlash);
        expect(storage.getItem('firefly-chat:model:session-c')).toBe(CHAT_MODEL_IDS.sol);
    });
});
