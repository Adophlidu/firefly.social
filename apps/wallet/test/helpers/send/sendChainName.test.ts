import { describe, expect, it } from 'vitest';

import { sendChainName } from '#/helpers/send/sendChainName.js';

describe('sendChainName', () => {
    it('names the wallet chains and Solana from their own tables', () => {
        expect(sendChainName(101)).toBe('Solana');
        expect(sendChainName(56, 'ignored')).not.toBe('ignored');
        expect(sendChainName(56)).not.toBe('');
    });

    it('falls back to the row’s own chain name outside the wallet chains (Cards on BSC Chapel)', () => {
        expect(sendChainName(97, 'BSC Testnet')).toBe('BSC Testnet');
        expect(sendChainName(97)).toBe('');
    });
});
