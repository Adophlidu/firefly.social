import { describe, expect, it } from 'vitest';

import { getStoredInputResponse, rememberInputResponse } from '#/lib/inputResponseStore.js';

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

describe('inputResponseStore', () => {
    it('returns undefined when nothing was stored for the request', () => {
        expect(getStoredInputResponse('req-1', new FakeStorage())).toBeUndefined();
    });

    it('restores a previously remembered option', () => {
        const storage = new FakeStorage();
        rememberInputResponse({ requestId: 'req-1', optionId: 'aave' }, storage);
        expect(getStoredInputResponse('req-1', storage)).toEqual({ optionId: 'aave' });
    });

    it('restores freeform text', () => {
        const storage = new FakeStorage();
        rememberInputResponse({ requestId: 'req-1', text: 'Just Aave' }, storage);
        expect(getStoredInputResponse('req-1', storage)).toEqual({ text: 'Just Aave' });
    });

    it('keeps each request isolated', () => {
        const storage = new FakeStorage();
        rememberInputResponse({ requestId: 'req-1', optionId: 'aave' }, storage);
        rememberInputResponse({ requestId: 'req-2', text: 'other' }, storage);
        expect(getStoredInputResponse('req-1', storage)).toEqual({ optionId: 'aave' });
        expect(getStoredInputResponse('req-2', storage)).toEqual({ text: 'other' });
    });

    it('ignores corrupt stored JSON', () => {
        const storage = new FakeStorage();
        storage.setItem('firefly-chat:input-responses', '{');
        expect(getStoredInputResponse('req-1', storage)).toBeUndefined();
    });
});
