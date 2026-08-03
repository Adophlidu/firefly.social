import { describe, expect, it } from 'vitest';

import { mergePerpsFills } from '@/components/Perps/perpsAccountSubscriptions.js';

function createFill(tid: number, time: number) {
    return {
        coin: 'BTC',
        px: '64000',
        sz: '0.001',
        side: 'B' as const,
        time,
        startPosition: '0',
        dir: 'Open Long',
        closedPnl: '0',
        hash: `0x${'0'.repeat(64)}` as `0x${string}`,
        oid: tid,
        crossed: true,
        fee: '0.01',
        tid,
        feeToken: 'USDC',
        twapId: null,
    };
}

describe('perps account subscriptions', () => {
    it('merges new fills ahead of the snapshot without duplicates', () => {
        const first = createFill(1, 100);
        const second = createFill(2, 200);

        expect(mergePerpsFills([first], [second, first])).toEqual([second, first]);
    });
});
