import { describe, expect, it } from 'vitest';

import { base64ToFile } from '../base64ToFile';

describe('base64ToFile', () => {
    it('decodes a data URI back into a File with the embedded mime type and given name', async () => {
        const dataUri = `data:text/plain;base64,${btoa('hello')}` as const;
        const file = base64ToFile(dataUri, 'greeting.txt');

        expect(file.name).toBe('greeting.txt');
        expect(file.type).toBe('text/plain');
        expect(await file.text()).toBe('hello');
    });
});
