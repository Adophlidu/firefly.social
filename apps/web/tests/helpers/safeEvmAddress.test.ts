import { describe, expect, it } from 'vitest';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';

const ADDRESS = '0x8ba1f109551bD432803012645Ac136ddd64DBA72';

describe('safeEvmAddress', () => {
    it('validates and preserves a mixed-case EVM address', () => {
        expect(safeEvmAddress(ADDRESS)).toBe(ADDRESS);
    });

    it('rejects malformed EVM addresses', () => {
        expect(() => safeEvmAddress('0X8ba1f109551bD432803012645Ac136ddd64DBA72')).toThrow('Invalid EVM address');
    });
});
