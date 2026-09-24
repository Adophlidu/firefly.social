import { NetworkType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import {
    ETH_NATIVE_TOKEN_ADDRESS,
    ETH_ZERO_ADDRESS,
    POL_NATIVE_TOKEN_ADDRESS,
    SOL_NATIVE_TOKEN_ADDRESS,
    SOL_ZERO_ADDRESS,
} from '#/constants.js';
import { ensureHexPrefix } from '#/utils/ensureHexPrefix.js';
import { formatAddress, formatTokenAddress, formatTokenAddressSui } from '#/utils/formatAddress.js';
import { getAddressType } from '#/utils/getAddressType.js';
import {
    isNativeTokenAddress,
    isNativeTokenOrSameAddress,
    isZeroAddress,
    isZeroAddressEthereum,
    isZeroAddressSolana,
} from '#/utils/isZeroAddress.js';

const VITALIK = '0xd8da6bf26964af9d7eed9e03e53415d37aa96045';
const VITALIK_CHECKSUM = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
const TRON_USDT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
const SUI_PADDED = `0x${'0'.repeat(63)}2::sui::SUI`;

describe('isZeroAddress', () => {
    it('treats the EVM zero and 0xeeee… addresses as zero', () => {
        expect(isZeroAddressEthereum(ETH_ZERO_ADDRESS)).toBe(true);
        expect(isZeroAddressEthereum(ETH_NATIVE_TOKEN_ADDRESS)).toBe(true);
        expect(isZeroAddressEthereum(ETH_NATIVE_TOKEN_ADDRESS.toUpperCase().replace('0X', '0x'))).toBe(true);
        expect(isZeroAddressEthereum(VITALIK)).toBe(false);
    });

    it('treats wrapped SOL as the Solana zero address', () => {
        expect(isZeroAddressSolana(SOL_ZERO_ADDRESS)).toBe(true);
        expect(isZeroAddressSolana(VITALIK)).toBe(false);
    });

    it('combines both chains', () => {
        expect(isZeroAddress(ETH_ZERO_ADDRESS)).toBe(true);
        expect(isZeroAddress(SOL_ZERO_ADDRESS)).toBe(true);
        expect(isZeroAddress(undefined)).toBe(false);
        expect(isZeroAddress(VITALIK)).toBe(false);
    });
});

describe('isNativeTokenAddress', () => {
    it('treats a missing address as native', () => {
        expect(isNativeTokenAddress(undefined)).toBe(true);
        expect(isNativeTokenAddress('')).toBe(true);
    });

    it.each([ETH_ZERO_ADDRESS, ETH_NATIVE_TOKEN_ADDRESS, SOL_NATIVE_TOKEN_ADDRESS, POL_NATIVE_TOKEN_ADDRESS])(
        'recognizes %s',
        (address) => {
            expect(isNativeTokenAddress(address)).toBe(true);
            expect(isNativeTokenAddress(address.toUpperCase())).toBe(true);
        },
    );

    it('rejects a regular token', () => {
        expect(isNativeTokenAddress(VITALIK)).toBe(false);
    });

    it('matches two native tokens or the same address ignoring case', () => {
        expect(isNativeTokenOrSameAddress(ETH_ZERO_ADDRESS, ETH_NATIVE_TOKEN_ADDRESS)).toBe(true);
        expect(isNativeTokenOrSameAddress(VITALIK, VITALIK_CHECKSUM)).toBe(true);
        expect(isNativeTokenOrSameAddress(ETH_ZERO_ADDRESS, VITALIK)).toBe(false);
    });
});

describe('getAddressType', () => {
    it('detects EVM and Solana addresses', () => {
        expect(getAddressType(VITALIK)).toBe(NetworkType.Ethereum);
        expect(getAddressType(SOL_ZERO_ADDRESS)).toBe(NetworkType.Solana);
    });

    it('returns null for anything else', () => {
        expect(getAddressType(TRON_USDT)).toBeNull();
        expect(getAddressType('hello')).toBeNull();
    });

    it('accepts a base58-looking string that is not 32 bytes only when not strict', () => {
        // Decodes to 33 bytes, so it is not a real public key.
        const broken = 'z'.repeat(44);
        expect(getAddressType(broken)).toBeNull();
        expect(getAddressType(broken, false)).toBe(NetworkType.Solana);
    });
});

describe('formatAddress', () => {
    it('checksums and shortens EVM addresses after the 0x prefix', () => {
        expect(formatAddress(VITALIK)).toBe(VITALIK_CHECKSUM);
        expect(formatAddress(VITALIK, 4)).toBe('0xd8dA...6045');
    });

    it('shortens Tron and Solana addresses', () => {
        expect(formatAddress(TRON_USDT, 4)).toBe('TR7N...Lj6t');
        expect(formatAddress(SOL_ZERO_ADDRESS, 4)).toBe('So11...1112');
    });

    it('strips leading zeros from Sui package ids', () => {
        expect(formatAddress(SUI_PADDED)).toBe('0x2::sui::SUI');
        expect(formatTokenAddressSui('0x2::sui::SUI')).toBe('0x2::sui::SUI');
    });

    it('returns unknown input unchanged', () => {
        expect(formatAddress('hello')).toBe('hello');
    });

    it('falls back to head…tail for unrecognized token ids', () => {
        expect(formatTokenAddress('abcdefghijklmnop')).toBe('abcdef...mnop');
        expect(formatTokenAddress(VITALIK)).toBe('0xd8dA...6045');
    });
});

describe('ensureHexPrefix', () => {
    it('adds 0x only when missing', () => {
        expect(ensureHexPrefix('abc')).toBe('0xabc');
        expect(ensureHexPrefix('0xabc')).toBe('0xabc');
    });
});
