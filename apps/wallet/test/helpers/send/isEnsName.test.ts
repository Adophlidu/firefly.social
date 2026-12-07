import { describe, expect, it } from 'vitest';

import { isEnsName } from '#/helpers/send/isEnsName.js';

describe('isEnsName', () => {
    it.each(['vitalik.eth', 'VITALIK.ETH', 'jesse.base.eth', 'under_score.eth', 'ö.eth', '🦊.eth'])(
        'accepts %s',
        (name) => {
            expect(isEnsName(name)).toBe(true);
        },
    );

    it.each([undefined, '', '.eth', 'vitalik', 'vitalik.et', 'vitalik.eth.limo', 'name.bnb', 'name.sol', 'a b.eth'])(
        'rejects %s',
        (name) => {
            expect(isEnsName(name)).toBe(false);
        },
    );
});
