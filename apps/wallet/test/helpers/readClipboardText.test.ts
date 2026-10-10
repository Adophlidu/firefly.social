// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest';

import { readClipboardText } from '#/helpers/readClipboardText.js';

/** jsdom ships no clipboard API; each case installs the readText it needs. */
function stubClipboardReadText(readText: () => Promise<string>) {
    Object.defineProperty(navigator, 'clipboard', {
        value: { readText },
        configurable: true,
    });
}

afterEach(() => {
    delete (navigator as { clipboard?: Clipboard }).clipboard;
});

describe('readClipboardText', () => {
    it('resolves with the text of a successful read', async () => {
        stubClipboardReadText(async () => '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045');
        await expect(readClipboardText()).resolves.toBe('0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045');
    });

    it("resolves with '' for an empty clipboard — a success the paste UI must not report as failure", async () => {
        stubClipboardReadText(async () => '');
        await expect(readClipboardText()).resolves.toBe('');
    });

    it('resolves with null when the read is denied', async () => {
        stubClipboardReadText(async () => {
            throw new DOMException('Read permission denied.', 'NotAllowedError');
        });
        await expect(readClipboardText()).resolves.toBe(null);
    });

    it('resolves with null when the clipboard API is unavailable', async () => {
        // No stub installed: navigator.clipboard is undefined in jsdom.
        await expect(readClipboardText()).resolves.toBe(null);
    });
});
