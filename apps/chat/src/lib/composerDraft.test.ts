import { describe, expect, it } from 'vitest';

import {
    getComposerDraftKey,
    readComposerTextDraft,
    restoreChatAttachment,
    writeComposerTextDraft,
} from '#/lib/composerDraft.js';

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

const contextCard = { name: '@firefly/token-card', payload: { coingecko_id: 'ethereum' } };

describe('composerDraft', () => {
    it('keys a blank chat apart from real sessions', () => {
        expect(getComposerDraftKey(null)).toBe('new');
        expect(getComposerDraftKey('session-a')).toBe('session-a');
    });

    it('round-trips text, quote and the attached card', () => {
        const storage = new FakeStorage();
        writeComposerTextDraft('session-a', { text: 'hello', quote: 'quoted', contextCard }, storage);
        expect(readComposerTextDraft('session-a', storage)).toEqual({ text: 'hello', quote: 'quoted', contextCard });
    });

    it('keeps each session isolated', () => {
        const storage = new FakeStorage();
        writeComposerTextDraft('session-a', { text: 'a', quote: null, contextCard: null }, storage);
        writeComposerTextDraft('session-b', { text: 'b', quote: null, contextCard: null }, storage);
        expect(readComposerTextDraft('session-a', storage)?.text).toBe('a');
        expect(readComposerTextDraft('session-b', storage)?.text).toBe('b');
    });

    it('removes the entry once the composer is empty', () => {
        const storage = new FakeStorage();
        writeComposerTextDraft('session-a', { text: 'hello', quote: null, contextCard: null }, storage);
        writeComposerTextDraft('session-a', { text: '', quote: null, contextCard: null }, storage);
        expect(storage.length).toBe(0);
        expect(readComposerTextDraft('session-a', storage)).toBeNull();
    });

    it('ignores malformed entries and cards that are not user client tools', () => {
        const storage = new FakeStorage();
        storage.setItem('firefly-chat:draft:broken', '{not json');
        expect(readComposerTextDraft('broken', storage)).toBeNull();

        storage.setItem(
            'firefly-chat:draft:session-a',
            JSON.stringify({ text: 'hi', quote: 42, contextCard: { name: '@firefly/price-chart', payload: {} } }),
        );
        expect(readComposerTextDraft('session-a', storage)).toEqual({ text: 'hi', quote: null, contextCard: null });
    });

    it('swallows storage that throws', () => {
        const storage = new FakeStorage();
        storage.setItem = () => {
            throw new Error('QuotaExceededError');
        };
        expect(() =>
            writeComposerTextDraft('session-a', { text: 'hello', quote: null, contextCard: null }, storage),
        ).not.toThrow();
    });

    it('rebuilds a preview URL for a stored attachment', () => {
        const restored = restoreChatAttachment({
            id: 'file-1',
            filename: 'a.png',
            mediaType: 'image/png',
            bytes: new Uint8Array([1, 2, 3]),
            size: 3,
        });
        expect(restored.previewUrl).toMatch(/^blob:/);
        expect(restored.bytes).toEqual(new Uint8Array([1, 2, 3]));
    });
});
