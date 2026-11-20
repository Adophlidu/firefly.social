import { describe, expect, it } from 'vitest';

import { sanitizeDStorageUrl } from '#/helpers/sanitizeDStorageUrl.js';

const CID = 'Qmec4ycELiGvzRjW9BiqhRkNtnxvZZjw3FXDc2DtkTkn85';

describe('sanitizeDStorageUrl', () => {
    it('resolves ipfs:// URLs through the Lens gateway', () => {
        expect(sanitizeDStorageUrl(`ipfs://${CID}`)).toBe(`https://gw.ipfs-lens.dev/ipfs/${CID}`);
        expect(sanitizeDStorageUrl(`ipfs://ipfs/${CID}`)).toBe(`https://gw.ipfs-lens.dev/ipfs/${CID}`);
    });

    it('resolves a bare CID through the Lens gateway', () => {
        expect(sanitizeDStorageUrl(CID)).toBe(`https://gw.ipfs-lens.dev/ipfs/${CID}`);
    });

    it('uses the given gateway when one is passed', () => {
        expect(sanitizeDStorageUrl(`ipfs://${CID}`, 'https://example.com/ipfs/')).toBe(
            `https://example.com/ipfs/${CID}`,
        );
    });

    it('resolves ar:// URLs through the Arweave gateway', () => {
        expect(sanitizeDStorageUrl('ar://abc')).toBe('https://arweave.net/abc');
    });
});
