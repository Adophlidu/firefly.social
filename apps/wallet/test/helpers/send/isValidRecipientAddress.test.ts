import { NetworkType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { isValidRecipientAddress } from '#/helpers/send/isValidRecipientAddress.js';

const EVM_ADDRESS = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
const SOLANA_ADDRESS = 'EL4owFVTbYWd6FhVYEtChruPRnakywVuk6qLtnEbzTpx';

describe('isValidRecipientAddress', () => {
    it('accepts a plain address of the matching chain family', () => {
        expect(isValidRecipientAddress(EVM_ADDRESS, NetworkType.Ethereum)).toBe(true);
        expect(isValidRecipientAddress(SOLANA_ADDRESS, NetworkType.Solana)).toBe(true);
    });

    it('rejects an address of the other chain family (FW-8250)', () => {
        expect(isValidRecipientAddress(SOLANA_ADDRESS, NetworkType.Ethereum)).toBe(false);
        expect(isValidRecipientAddress(EVM_ADDRESS, NetworkType.Solana)).toBe(false);
    });

    it('rejects domains, partial input and empty values', () => {
        expect(isValidRecipientAddress('vitalik.eth', NetworkType.Ethereum)).toBe(false);
        expect(isValidRecipientAddress('0xd8dA6BF26964aF9D7eEd', NetworkType.Ethereum)).toBe(false);
        expect(isValidRecipientAddress('', NetworkType.Ethereum)).toBe(false);
        expect(isValidRecipientAddress(undefined, NetworkType.Ethereum)).toBe(false);
    });
});
